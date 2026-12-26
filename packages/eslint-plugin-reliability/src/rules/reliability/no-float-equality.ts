/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-float-equality
 * Binary floating point cannot store most decimal fractions: `0.1 + 0.2` is
 * `0.30000000000000004`, so `total === 0.3` is false for a total that is
 * correct. The rule reports an equality test (`===`, `!==`, `==`, `!=`), a
 * `switch` case, the two-sided range that collapses to equality
 * (`x <= v && x >= v`, `x < v || x > v`) and a test assertion
 * (`expect(x).toBe(v)`, `assert.strictEqual(x, v)`) when one side is a
 * number the machine cannot hold exactly.
 *
 * A number is floating-point sensitive when it is a decimal literal with no
 * exact binary form (`0.3`, `1e-7`; not `0.5`, `1.25`, `1e15`), arithmetic
 * that involves one, a division of integers whose quotient has no exact
 * binary form (`10 / 3`; not `3 / 2`), or a `const` that holds one. Arithmetic
 * of literals that lands on a safe integer (`1000 * 1.2`) is exact enough to
 * compare and is not reported.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  objectKeyName,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'floatEquality';
type RuleOptions = [];
type Node = TSESTree.Node;
type Variable = TSESLint.Scope.Variable;

const EQUALITY = new Set(['===', '!==', '==', '!=']);
const ARITHMETIC = new Set(['+', '-', '*', '%', '**']);
const CONSTANT_ARITHMETIC = new Set(['+', '-', '*', '/', '%', '**']);

/** What the test frameworks call "equal to": the matchers that compare with `===` or deep equality. */
const JEST_MATCHERS = new Set(['toBe', 'toEqual', 'toStrictEqual']);
const CHAI_MATCHERS = new Set(['equal', 'equals', 'eq', 'eql', 'eqls']);
/** Words chai chains between `expect(x)` and the matcher; they read as English and mean nothing. */
const CHAI_LINKS = new Set([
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
  'at',
  'of',
  'same',
  'not',
  'deep',
  'strict',
]);
const ASSERT_METHODS = new Set([
  'equal',
  'notEqual',
  'strictEqual',
  'notStrictEqual',
  'deepEqual',
  'notDeepEqual',
  'deepStrictEqual',
  'notDeepStrictEqual',
]);
const JEST_MODULES = new Set([
  'vitest',
  'bun:test',
  '@jest/globals',
  '@playwright/test',
]);
const NODE_ASSERT_MODULES = new Set([
  'assert',
  'node:assert',
  'assert/strict',
  'node:assert/strict',
]);
const CYPRESS_EQUAL = new Set(['equal', 'eq', 'eql', 'be.equal', 'deep.equal']);

/** Is the decimal literal one that has no exact binary form? */
function isInexactDecimal(raw: string): boolean {
  const text = raw.replaceAll('_', '').toLowerCase();
  const match = /^(\d*)\.?(\d*)(?:e([+-]?\d+))?$/.exec(text);
  if (!match || (!text.includes('.') && !text.includes('e'))) return false;
  const [, whole, fraction, exponent] = match;
  // value = digits / 10^places; binary-exact only if 5^places divides digits.
  const digits = BigInt(whole + fraction);
  const places = fraction.length - Number(exponent ?? 0);
  if (digits === BigInt(0) || places <= 0) return false;
  return digits % BigInt(5) ** BigInt(places) !== BigInt(0);
}

function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}

/** Does `n / d` have a quotient with no exact binary form? */
function isInexactQuotient(n: number, d: number): boolean {
  if (d === 0 || !Number.isInteger(n) || Number.isInteger(n / d)) return false;
  let denominator = Math.abs(d) / gcd(n, d);
  while (denominator % 2 === 0) denominator /= 2;
  return denominator !== 1;
}

function numberOf(node: Node): number | undefined {
  const literal = node.type === AST_NODE_TYPES.Literal ? node.value : undefined;
  if (typeof literal === 'number') return literal;
  if (
    node.type === AST_NODE_TYPES.UnaryExpression &&
    (node.operator === '-' || node.operator === '+')
  ) {
    const value = numberOf(node.argument);
    return value !== undefined && node.operator === '-' ? -value : value;
  }
  return undefined;
}

/** The value of arithmetic over number literals only, or undefined. */
function constantValue(node: Node): number | undefined {
  const literal = numberOf(node);
  if (literal !== undefined) return literal;
  if (
    node.type !== AST_NODE_TYPES.BinaryExpression ||
    !CONSTANT_ARITHMETIC.has(node.operator)
  )
    return undefined;
  const left = constantValue(node.left);
  const right = constantValue(node.right);
  if (left === undefined || right === undefined) return undefined;
  switch (node.operator) {
    case '+':
      return left + right;
    case '-':
      return left - right;
    case '*':
      return left * right;
    case '/':
      return right === 0 ? undefined : left / right;
    case '%':
      return right === 0 ? undefined : left % right;
    default:
      return left ** right;
  }
}

/** `a as T`, `a!`, `<T>a`, `a satisfies T` evaluate to `a`. */
function unwrap(node: Node): Node {
  return node.type === AST_NODE_TYPES.TSAsExpression ||
    node.type === AST_NODE_TYPES.TSNonNullExpression ||
    node.type === AST_NODE_TYPES.TSTypeAssertion ||
    node.type === AST_NODE_TYPES.TSSatisfiesExpression
    ? unwrap(node.expression)
    : node;
}

/** The module a binding comes from, and the name it has there. */
function originOf(
  variable: Variable,
): { source: string; name: string } | undefined {
  const def = variable.defs[0];
  if (def.type === 'ImportBinding') {
    const spec = def.node;
    const { source } = def.parent as TSESTree.ImportDeclaration;
    const name =
      spec.type === AST_NODE_TYPES.ImportSpecifier
        ? spec.imported.type === AST_NODE_TYPES.Identifier
          ? spec.imported.name
          : String(spec.imported.value)
        : spec.type === AST_NODE_TYPES.ImportDefaultSpecifier
          ? 'default'
          : '*';
    return { source: String(source.value), name };
  }
  if (def.type !== 'Variable') return undefined;
  const declarator = def.node as TSESTree.VariableDeclarator;
  const init = declarator.init && unwrap(declarator.init);
  if (
    !init ||
    init.type !== AST_NODE_TYPES.CallExpression ||
    init.callee.type !== AST_NODE_TYPES.Identifier ||
    init.callee.name !== 'require' ||
    init.arguments[0]?.type !== AST_NODE_TYPES.Literal
  )
    return undefined;
  const source = String(init.arguments[0].value);
  if (declarator.id.type === AST_NODE_TYPES.Identifier)
    return { source, name: '*' };
  if (declarator.id.type !== AST_NODE_TYPES.ObjectPattern) return undefined;
  for (const property of declarator.id.properties) {
    if (
      property.type === AST_NODE_TYPES.Property &&
      property.value.type === AST_NODE_TYPES.Identifier &&
      property.value.name === variable.name
    ) {
      const name = objectKeyName(property);
      return name === null ? undefined : { source, name };
    }
  }
  // A rest element, a default value or a computed key: not a plain import of one name.
  return undefined;
}

export const noFloatEquality = createRule<RuleOptions, MessageIds>({
  name: 'no-float-equality',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-float-equality.md',
      description:
        'Disallow testing floating point numbers for equality with a value that has no exact binary form',
    },
    messages: {
      floatEquality: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Float equality',
        description:
          'Binary floating point cannot hold this value exactly, so an equality test on it fails for correct results (`0.1 + 0.2 !== 0.3`)',
        severity: 'MEDIUM',
        fix: 'Compare with a tolerance (`Math.abs(a - b) < Number.EPSILON * scale`), or in integer units such as cents',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-float-equality.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const report = (node: Node) =>
      context.report({ node, messageId: 'floatEquality' });

    const variableOf = (id: TSESTree.Identifier): Variable | undefined => {
      for (
        let scope: TSESLint.Scope.Scope | null =
          context.sourceCode.getScope(id);
        scope;
        scope = scope.upper
      ) {
        const variable = scope.set.get(id.name);
        // A global the config declares has no definition in this file.
        if (variable && variable.defs.length > 0) return variable;
      }
      return undefined;
    };

    /** A `const` that holds a floating point sensitive value. */
    const isFloatConst = (id: TSESTree.Identifier, seen: Set<Variable>) => {
      const variable = variableOf(id);
      const def = variable?.defs[0];
      if (!variable || seen.has(variable) || def?.type !== 'Variable')
        return false;
      const declarator = def.node as TSESTree.VariableDeclarator;
      if (
        (def.parent as TSESTree.VariableDeclaration).kind !== 'const' ||
        declarator.id.type !== AST_NODE_TYPES.Identifier ||
        !declarator.init
      )
        return false;
      seen.add(variable);
      return isFloat(declarator.init, seen);
    };

    const isFloat = (raw: Node, seen: Set<Variable>): boolean => {
      const node = unwrap(raw);
      if (node.type === AST_NODE_TYPES.Literal)
        return typeof node.value === 'number' && isInexactDecimal(node.raw);
      if (node.type === AST_NODE_TYPES.UnaryExpression)
        return (
          (node.operator === '-' || node.operator === '+') &&
          isFloat(node.argument, seen)
        );
      if (node.type === AST_NODE_TYPES.BinaryExpression) {
        const value = constantValue(node);
        if (value !== undefined && Number.isSafeInteger(value)) return false;
        const involves = isFloat(node.left, seen) || isFloat(node.right, seen);
        if (node.operator === '/') {
          const n = numberOf(node.left);
          const d = numberOf(node.right);
          return (
            involves ||
            (n !== undefined && d !== undefined && isInexactQuotient(n, d))
          );
        }
        return ARITHMETIC.has(node.operator) && involves;
      }
      return (
        node.type === AST_NODE_TYPES.Identifier && isFloatConst(node, seen)
      );
    };

    const sensitive = (node: Node) => isFloat(node, new Set());

    const sameTokens = (a: Node, b: Node) => {
      const x = context.sourceCode.getTokens(a);
      const y = context.sourceCode.getTokens(b);
      return (
        x.length === y.length &&
        x.every((token, i) => token.value === y[i].value)
      );
    };

    /** The same operand, however its members are spelled: `a.b` is `a["b"]`. */
    const sameOperand = (a: Node, b: Node): boolean => {
      if (
        a.type !== AST_NODE_TYPES.MemberExpression ||
        b.type !== AST_NODE_TYPES.MemberExpression
      )
        return sameTokens(a, b);
      const x = propertyName(a);
      const y = propertyName(b);
      if (x !== null || y !== null)
        return x === y && sameOperand(a.object, b.object);
      return (
        a.computed === b.computed &&
        sameOperand(a.object, b.object) &&
        sameOperand(a.property, b.property)
      );
    };

    /** `x <= v && x >= v` (equality) and `x < v || x > v` (inequality). */
    const isRangeEquality = (node: TSESTree.LogicalExpression) => {
      const operators =
        node.operator === '&&'
          ? ['<=', '>=']
          : node.operator === '||'
            ? ['<', '>']
            : [];
      const { left, right } = node;
      if (
        left.type !== AST_NODE_TYPES.BinaryExpression ||
        right.type !== AST_NODE_TYPES.BinaryExpression ||
        !operators.includes(left.operator) ||
        !operators.includes(right.operator)
      )
        return false;
      // [subject, bound, subject sits above the bound]
      const readings = (c: TSESTree.BinaryExpression) => {
        const upward = c.operator === '>' || c.operator === '>=';
        return [
          [c.left, c.right, upward],
          [c.right, c.left, !upward],
        ] as const;
      };
      return readings(left).some(([ls, lb, lAbove]) =>
        readings(right).some(
          ([rs, rb, rAbove]) =>
            lAbove !== rAbove &&
            sameOperand(ls, rs) &&
            sameOperand(lb, rb) &&
            (sensitive(ls) || sensitive(lb)),
        ),
      );
    };

    /** Is `expect` the test runner's (a global or an import), not a local helper? */
    const expectKind = (
      id: TSESTree.Identifier,
    ): 'jest' | 'chai' | 'any' | undefined => {
      const variable = variableOf(id);
      if (!variable) return id.name === 'expect' ? 'any' : undefined;
      const origin = originOf(variable);
      if (origin?.name !== 'expect') return undefined;
      if (JEST_MODULES.has(origin.source)) return 'jest';
      return origin.source === 'chai' ? 'chai' : undefined;
    };

    /** `expect(actual).<chain>.<matcher>(expected)`. */
    const expectAssertion = (node: TSESTree.CallExpression) => {
      const { callee } = node;
      if (
        callee.type !== AST_NODE_TYPES.MemberExpression ||
        node.arguments.length !== 1
      )
        return undefined;
      const matcher = propertyName(callee);
      if (matcher === null) return undefined;
      const links: string[] = [];
      let subject: Node = callee.object;
      while (subject.type === AST_NODE_TYPES.MemberExpression) {
        const link = propertyName(subject);
        if (link === null) return undefined;
        links.push(link);
        subject = subject.object;
      }
      if (
        subject.type !== AST_NODE_TYPES.CallExpression ||
        subject.callee.type !== AST_NODE_TYPES.Identifier ||
        subject.arguments.length !== 1
      )
        return undefined;
      const kind = expectKind(subject.callee);
      if (!kind) return undefined;
      const jest =
        (kind === 'jest' || kind === 'any') &&
        JEST_MATCHERS.has(matcher) &&
        links.every((link) => link === 'not') &&
        links.length < 2;
      const chai =
        (kind === 'chai' || kind === 'any') &&
        CHAI_MATCHERS.has(matcher) &&
        links.every((link) => CHAI_LINKS.has(link));
      return jest || chai
        ? {
            actual: subject.arguments[0],
            expected: node.arguments[0],
            at: callee.property,
          }
        : undefined;
    };

    /** `assert.strictEqual(actual, expected)` of node:assert or chai, or the same method imported by name. */
    const assertAssertion = (node: TSESTree.CallExpression) => {
      const { callee } = node;
      let method: string | undefined;
      let root: TSESTree.Identifier | undefined;
      const named =
        callee.type === AST_NODE_TYPES.MemberExpression
          ? propertyName(callee)
          : null;
      if (callee.type === AST_NODE_TYPES.Identifier) {
        root = callee;
      } else if (
        callee.type === AST_NODE_TYPES.MemberExpression &&
        callee.object.type === AST_NODE_TYPES.Identifier &&
        named !== null
      ) {
        root = callee.object;
        method = named;
      }
      const variable = root && variableOf(root);
      const origin = variable && originOf(variable);
      if (!origin || node.arguments.length < 2) return undefined;
      const viaNamespace = method !== undefined;
      method ??= origin.name;
      const fromAssert =
        NODE_ASSERT_MODULES.has(origin.source) ||
        (origin.source === 'chai' && origin.name === 'assert');
      const namespaced =
        origin.name === '*' ||
        origin.name === 'default' ||
        origin.name === 'assert';
      return fromAssert &&
        viaNamespace === namespaced &&
        ASSERT_METHODS.has(method)
        ? {
            actual: node.arguments[0],
            expected: node.arguments[1],
            at: callee,
          }
        : undefined;
    };

    /** `cy.wrap(actual).should('equal', expected)`. */
    const cypressAssertion = (node: TSESTree.CallExpression) => {
      const { callee } = node;
      if (
        callee.type !== AST_NODE_TYPES.MemberExpression ||
        propertyName(callee) !== 'should'
      )
        return undefined;
      const [kind, expected] = node.arguments;
      const wrap = callee.object;
      if (
        kind?.type !== AST_NODE_TYPES.Literal ||
        !CYPRESS_EQUAL.has(String(kind.value)) ||
        !expected ||
        wrap.type !== AST_NODE_TYPES.CallExpression ||
        wrap.arguments.length !== 1 ||
        wrap.callee.type !== AST_NODE_TYPES.MemberExpression ||
        wrap.callee.object.type !== AST_NODE_TYPES.Identifier ||
        wrap.callee.object.name !== 'cy' ||
        variableOf(wrap.callee.object) ||
        propertyName(wrap.callee) !== 'wrap'
      )
        return undefined;
      return { actual: wrap.arguments[0], expected, at: callee.property };
    };

    return {
      BinaryExpression(node: TSESTree.BinaryExpression) {
        if (
          EQUALITY.has(node.operator) &&
          (sensitive(node.left) || sensitive(node.right))
        )
          report(node);
      },
      LogicalExpression(node: TSESTree.LogicalExpression) {
        if (isRangeEquality(node)) report(node);
      },
      SwitchCase(node: TSESTree.SwitchCase) {
        if (node.test && sensitive(node.test)) report(node.test);
      },
      CallExpression(node: TSESTree.CallExpression) {
        const assertion =
          expectAssertion(node) ??
          assertAssertion(node) ??
          cypressAssertion(node);
        if (
          assertion &&
          (sensitive(assertion.actual) || sensitive(assertion.expected))
        )
          report(assertion.at);
      },
    };
  },
});
