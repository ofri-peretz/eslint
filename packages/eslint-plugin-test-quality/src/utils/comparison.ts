/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/** One shape for "what does this assertion compare?" across the libraries. */
import type { TSESTree } from '@interlace/eslint-devkit';
import { AST_NODE_TYPES, propertyName } from '@interlace/eslint-devkit';
import {
  type SourceCode,
  assertCallOf,
  chainOf,
  expectationOf,
  resolveValue,
  isExpect,
} from './test-ast';

export type Predicate =
  | 'truthy'
  | 'falsy'
  | 'true'
  | 'false'
  | 'defined'
  | 'undefined'
  | 'null'
  | 'exists';

export type Style = 'jest' | 'chai-bdd' | 'chai-assert' | 'node' | 'cypress';

export interface Assertion {
  style: Style;
  /** `strict`: identity; `loose`: `==`; `deep`: structure. */
  comparison: 'strict' | 'loose' | 'deep' | null;
  predicate: Predicate | null;
  actual: TSESTree.Node;
  expected: TSESTree.Node | null;
  negated: boolean;
  /** The matcher or method name, the place to rename. */
  matcher: TSESTree.Node;
}

const JEST_PREDICATES: Record<string, Predicate> = {
  toBeTruthy: 'truthy',
  toBeFalsy: 'falsy',
  toBeDefined: 'defined',
  toBeUndefined: 'undefined',
  toBeNull: 'null',
};
const JEST_COMPARISONS: Record<string, 'strict' | 'deep'> = {
  toBe: 'strict',
  toEqual: 'deep',
  toStrictEqual: 'deep',
};
const CHAI_PREDICATES: Record<string, Predicate> = {
  ok: 'truthy',
  true: 'true',
  false: 'false',
  null: 'null',
  undefined: 'undefined',
  exist: 'exists',
};
const CHAI_COMPARISONS = new Set(['equal', 'equals', 'eq', 'eql', 'eqls']);
const CHAI_WORDS = new Set([
  'to',
  'be',
  'been',
  'is',
  'that',
  'which',
  'and',
  'has',
  'have',
  'with',
  'deep',
  'not',
  'should',
]);

const value = (
  argument: TSESTree.CallExpressionArgument | undefined,
): TSESTree.Node | null =>
  argument && argument.type !== AST_NODE_TYPES.SpreadElement ? argument : null;

/** `expect(a).to.<words>` or `a.should.<words>`, ending in `last`. */
function chaiSubject(
  sourceCode: SourceCode,
  last: TSESTree.MemberExpression,
): { actual: TSESTree.Node; words: string[] } | null {
  const words: string[] = [];
  let current: TSESTree.Node = last.object;
  while (current.type === AST_NODE_TYPES.MemberExpression) {
    const name = propertyName(current);
    if (name === null || !CHAI_WORDS.has(name)) return null;
    words.push(name);
    if (name === 'should') return { actual: current.object, words };
    current = current.object;
  }
  if (
    words.length === 0 ||
    current.type !== AST_NODE_TYPES.CallExpression ||
    current.callee.type !== AST_NODE_TYPES.Identifier ||
    !isExpect(sourceCode, current.callee)
  )
    return null;
  const actual = value(current.arguments[0]);
  return actual ? { actual, words } : null;
}

/** A chai property assertion: `expect(a).to.be.true`. */
export function propertyAssertionOf(
  sourceCode: SourceCode,
  node: TSESTree.MemberExpression,
): Assertion | null {
  const name = propertyName(node);
  const predicate = name && CHAI_PREDICATES[name];
  if (!predicate || node.parent?.type === AST_NODE_TYPES.MemberExpression)
    return null;
  const subject = chaiSubject(sourceCode, node);
  return subject
    ? {
        style: 'chai-bdd',
        comparison: null,
        predicate,
        actual: subject.actual,
        expected: null,
        negated: subject.words.includes('not'),
        matcher: node.property,
      }
    : null;
}

export function callAssertionOf(
  sourceCode: SourceCode,
  node: TSESTree.CallExpression,
): Assertion | null {
  const assert = assertCallOf(sourceCode, node);
  if (assert) {
    const { method, library } = assert;
    const style: Style = library === 'chai' ? 'chai-assert' : 'node';
    const actual = value(node.arguments[0]);
    if (!actual) return null;
    const matcher =
      node.callee.type === AST_NODE_TYPES.MemberExpression
        ? node.callee.property
        : node.callee;
    const base = { style, actual, matcher, negated: false };
    if (method === 'ok')
      return { ...base, comparison: null, predicate: 'truthy', expected: null };
    const expected = value(node.arguments[1]);
    const found = /^(not)?(deep)?(strict)?equal$/i.exec(
      method.replace(/^notDeep/, 'notdeep'),
    );
    if (!expected || !found) return null;
    const [, not, deep, strict] = found;
    const strictMode = !!strict || assert.strict;
    return {
      ...base,
      negated: !!not,
      expected,
      predicate: null,
      comparison: deep
        ? library === 'node' && !strictMode
          ? 'loose'
          : 'deep'
        : strictMode
          ? 'strict'
          : 'loose',
    };
  }
  const { callee } = node;
  if (callee.type !== AST_NODE_TYPES.MemberExpression) return null;
  const name = propertyName(callee);
  if (name === null) return null;

  if (name === 'should' || name === 'and') {
    // Cypress: `cy.get(a).should('eq', b)`.
    if (chainOf(callee)?.root.name !== 'cy') return null;
    const [chainer, argument] = node.arguments;
    const text =
      chainer?.type === AST_NODE_TYPES.Literal ? String(chainer.value) : '';
    const found = /^(not\.)?(deep\.)?(eq|equal|eql)$/.exec(text);
    const expected = value(argument);
    return found && expected
      ? {
          style: 'cypress',
          comparison: found[2] || found[3] === 'eql' ? 'deep' : 'strict',
          predicate: null,
          actual: callee.object,
          expected,
          negated: !!found[1],
          matcher: chainer,
        }
      : null;
  }

  const expectation = expectationOf(sourceCode, node);
  if (expectation?.actual && !expectation.async) {
    const predicate = JEST_PREDICATES[name];
    const comparison = JEST_COMPARISONS[name];
    const expected = value(node.arguments[0]);
    const base = {
      style: 'jest' as const,
      actual: expectation.actual,
      negated: expectation.negated,
      matcher: callee.property,
    };
    if (predicate && node.arguments.length === 0)
      return { ...base, predicate, comparison: null, expected: null };
    if (comparison && expected && node.arguments.length === 1)
      return { ...base, comparison, predicate: null, expected };
  }

  if (!CHAI_COMPARISONS.has(name)) return null;
  const subject = chaiSubject(sourceCode, callee);
  const expected = value(node.arguments[0]);
  return subject && expected
    ? {
        style: 'chai-bdd',
        comparison:
          subject.words.includes('deep') || name.startsWith('eql')
            ? 'deep'
            : 'strict',
        predicate: null,
        actual: subject.actual,
        expected,
        negated: subject.words.includes('not'),
        matcher: callee.property,
      }
    : null;
}

type Binary = (l: never, r: never) => unknown;
const OPERATORS: Record<string, Binary> = {
  '+': (l: number, r: number) => l + r,
  '-': (l: number, r: number) => l - r,
  '*': (l: number, r: number) => l * r,
  '/': (l: number, r: number) => l / r,
  '%': (l: number, r: number) => l % r,
  '**': (l: number, r: number) => l ** r,
  '<<': (l: number, r: number) => l << r,
  '>>': (l: number, r: number) => l >> r,
  '>>>': (l: number, r: number) => l >>> r,
  '&': (l: number, r: number) => l & r,
  '|': (l: number, r: number) => l | r,
  '^': (l: number, r: number) => l ^ r,
  '===': (l: number, r: number) => l === r,
  '!==': (l: number, r: number) => l !== r,
  // oxlint-disable-next-line eqeqeq -- the text or the comparison is meant literally
  '==': (l: number, r: number) => l == r,
  // oxlint-disable-next-line eqeqeq -- the text or the comparison is meant literally
  '!=': (l: number, r: number) => l != r,
  '<': (l: number, r: number) => l < r,
  '<=': (l: number, r: number) => l <= r,
  '>': (l: number, r: number) => l > r,
  '>=': (l: number, r: number) => l >= r,
};
/** The left value that decides a logical expression without its right side. */
const SHORT_CIRCUITS: Record<string, (left: unknown) => boolean> = {
  '&&': (left) => !left,
  '||': (left) => !!left,
  '??': (left) => left !== null && left !== undefined,
};
const UNARY: Record<string, (value: never) => unknown> = {
  '!': (v: unknown) => !v,
  '-': (v: number) => -v,
  '+': (v: number) => +v,
  typeof: (v: unknown) => typeof v,
};

/** The value of an expression made of literals and `const`s only. */
export function constantOf(
  sourceCode: SourceCode,
  node: TSESTree.Node,
  depth = 0,
): { value: unknown } | null {
  // Stops `const a = -a`.
  if (depth > 50) return null;
  const resolved = resolveValue(sourceCode, node);
  const next = (child: TSESTree.Node) =>
    constantOf(sourceCode, child, depth + 1);
  switch (resolved.type) {
    case AST_NODE_TYPES.Literal:
      return 'regex' in resolved ? null : { value: resolved.value };
    case AST_NODE_TYPES.Identifier:
      if (resolved.name === 'undefined') return { value: undefined };
      // `const b = a` follows on to `a`.
      return resolved === node ? null : next(resolved);
    case AST_NODE_TYPES.TemplateLiteral:
      return resolved.expressions.length === 0
        ? { value: resolved.quasis[0].value.cooked }
        : null;
    case AST_NODE_TYPES.UnaryExpression: {
      if (resolved.operator === 'void') return { value: undefined };
      const argument = next(resolved.argument);
      const operate = UNARY[resolved.operator];
      return argument && operate
        ? attempt(() => operate(argument.value as never))
        : null;
    }
    case AST_NODE_TYPES.BinaryExpression:
    case AST_NODE_TYPES.LogicalExpression: {
      const left = next(resolved.left as TSESTree.Node);
      if (!left) return null;
      if (SHORT_CIRCUITS[resolved.operator]?.(left.value)) return left;
      const right = next(resolved.right);
      if (!right) return null;
      if (SHORT_CIRCUITS[resolved.operator]) return right;
      const operate = OPERATORS[resolved.operator];
      return operate
        ? attempt(() => operate(left.value as never, right.value as never))
        : null;
    }
    default:
      return null;
  }
}

/** `+1n` and `1n + 1` throw: such an expression has no value. */
function attempt(run: () => unknown): { value: unknown } | null {
  try {
    return { value: run() };
  } catch {
    return null;
  }
}
