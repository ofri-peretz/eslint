/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-impossible-length-comparison
 * `.length` and `.size` are never negative, so `arr.length < 0` is always
 * false and `arr.length >= 0` is always true. The check was meant to be
 * `=== 0` or `> 0`. Reported: a comparison of `x.length` or `x.size` with a
 * static number (a literal, `Number.X`/`Math.X`, or a `const` bound to one)
 * whose result is fixed by that fact. Not reported: a `this` or `super`
 * receiver (a class may define its own `size`), an optional chain, an object
 * literal binding (its `length` is whatever it says), and a `width`/`height`/
 * `depth` check beside it (`length` is a dimension there).
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'impossible';
type RuleOptions = [];

const FLIP: Record<string, string> = {
  '<': '>',
  '<=': '>=',
  '>': '<',
  '>=': '<=',
};

/** The result when `length OP v` is fixed for every length ≥ 0, else null. */
function fixedResult(op: string, v: number): boolean | null {
  switch (op) {
    case '<':
      return v <= 0 ? false : null;
    case '<=':
      return v < 0 ? false : null;
    case '>':
      return v < 0 ? true : null;
    case '>=':
      return v <= 0 ? true : null;
    case '==':
    case '===':
      return v < 0 ? false : null;
    case '!=':
    case '!==':
      return v < 0 ? true : null;
    default:
      return null;
  }
}

const TS_WRAPPERS = new Set<string>([
  AST_NODE_TYPES.TSAsExpression,
  AST_NODE_TYPES.TSNonNullExpression,
  AST_NODE_TYPES.TSSatisfiesExpression,
  AST_NODE_TYPES.TSTypeAssertion,
]);

/** `x as T`, `x!`, `x satisfies T`, `<T>x` are all `x` at run time. */
function unwrap(node: TSESTree.Node): TSESTree.Node {
  while (TS_WRAPPERS.has(node.type))
    node = (node as TSESTree.TSAsExpression).expression;
  return node;
}

/** `a.length`, `a.b.size`: a plain `.length`/`.size` read with no optional link. */
function isLength(n: TSESTree.Node): n is TSESTree.MemberExpression {
  return (
    n.type === AST_NODE_TYPES.MemberExpression &&
    !n.optional &&
    // @vocabulary ECMAScript: Array/String/TypedArray .length, Map/Set .size.
    ['length', 'size'].includes(propertyName(n) ?? '')
  );
}

/** The receiver chain has `?.` (a ChainExpression: the read may be `undefined`), or is `this`/`super`. */
function hasUnknownReceiver(object: TSESTree.Node): boolean {
  for (let n = unwrap(object); ;) {
    switch (n.type) {
      case AST_NODE_TYPES.ChainExpression:
      case AST_NODE_TYPES.ThisExpression:
      case AST_NODE_TYPES.Super:
        return true;
      case AST_NODE_TYPES.MemberExpression:
        n = unwrap(n.object);
        break;
      case AST_NODE_TYPES.CallExpression:
        n = unwrap(n.callee);
        break;
      default:
        return false;
    }
  }
}

/** `const o = {...}`: a user object, whose `.length` may be anything. */
function isObjectLiteralBinding(
  object: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
): boolean {
  if (object.type !== AST_NODE_TYPES.Identifier) return false;
  return (
    findVariable(object.name, scope)?.defs.some(
      (d) =>
        d.node.type === AST_NODE_TYPES.VariableDeclarator &&
        d.node.init !== null &&
        unwrap(d.node.init).type === AST_NODE_TYPES.ObjectExpression,
    ) ?? false
  );
}

function findVariable(
  name: string,
  scope: TSESLint.Scope.Scope,
): TSESLint.Scope.Variable | undefined {
  for (let s: TSESLint.Scope.Scope | null = scope; s; s = s.upper) {
    const v = s.set.get(name);
    if (v) return v;
  }
  return undefined;
}

const NUMERIC_GLOBALS: Record<string, Record<string, number>> = {
  Number: Number as unknown as Record<string, number>,
  Math: Math as unknown as Record<string, number>,
};

/**
 * The number `n` always evaluates to: a literal, `+`/`-` of one, an unshadowed
 * `Number.X`/`Math.X` constant, or a `const` bound to one of those.
 */
function numberValue(
  node: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
  depth = 0,
): number | undefined {
  const n = unwrap(node);
  if (depth > 8) return undefined;
  switch (n.type) {
    case AST_NODE_TYPES.Literal:
      return typeof n.value === 'number' ? n.value : undefined;
    case AST_NODE_TYPES.UnaryExpression: {
      if (n.operator !== '-' && n.operator !== '+') return undefined;
      const v = numberValue(n.argument, scope, depth + 1);
      return v === undefined ? undefined : n.operator === '-' ? -v : v;
    }
    case AST_NODE_TYPES.MemberExpression: {
      if (n.object.type !== AST_NODE_TYPES.Identifier) return undefined;
      const ns = NUMERIC_GLOBALS[n.object.name];
      if (!ns || findVariable(n.object.name, scope)?.defs.length)
        return undefined;
      const key = n.computed
        ? n.property.type === AST_NODE_TYPES.Literal
          ? String(n.property.value)
          : undefined
        : (n.property as TSESTree.Identifier).name;
      const v = key === undefined ? undefined : ns[key];
      return typeof v === 'number' ? v : undefined;
    }
    case AST_NODE_TYPES.Identifier: {
      const def = findVariable(n.name, scope)?.defs[0];
      if (
        def?.node.type !== AST_NODE_TYPES.VariableDeclarator ||
        (def.parent as TSESTree.VariableDeclaration).kind !== 'const' ||
        !def.node.init
      )
        return undefined;
      return numberValue(def.node.init, scope, depth + 1);
    }
    default:
      return undefined;
  }
}

const SHAPE = new Set(['width', 'height', 'depth']);

/** `d.width && d.length < 0`: `.length` is a dimension here, not a count. */
function isShapeCheck(
  node: TSESTree.Node,
  object: string,
  text: (n: TSESTree.Node) => string,
): boolean {
  const operands: TSESTree.Node[] = [];
  for (
    let p = node.parent;
    p?.type === AST_NODE_TYPES.LogicalExpression && p.operator === '&&';
    p = p.parent
  )
    operands.push(p.left, p.right);
  return operands.some((o) => {
    const m = unwrap(o);
    return (
      m.type === AST_NODE_TYPES.MemberExpression &&
      SHAPE.has(propertyName(m) ?? '') &&
      text(m.object) === object
    );
  });
}

const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-impossible-length-comparison.md';

export const noImpossibleLengthComparison = createRule<RuleOptions, MessageIds>(
  {
    name: 'no-impossible-length-comparison',
    meta: {
      interop: { runtimes: ['eslint', 'oxlint'] },
      type: 'problem',
      docs: {
        url: DOC,
        description:
          'Disallow comparing `.length` or `.size` with a number in a way that is always true or always false',
      },
      messages: {
        impossible: formatLLMMessage({
          icon: MessageIcons.WARNING,
          issueName: 'Impossible length comparison',
          description:
            '`.{{prop}}` is never negative, so this comparison is always {{result}}',
          severity: 'HIGH',
          fix: 'Compare with `=== 0` or `> 0`, or remove the dead check',
          documentationLink: DOC,
        }),
      },
      schema: [],
    },
    defaultOptions: [],

    createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
      return {
        BinaryExpression(node: TSESTree.BinaryExpression) {
          const left = unwrap(node.left);
          const right = unwrap(node.right);
          let member: TSESTree.MemberExpression;
          let other: TSESTree.Node;
          let op: string = node.operator;
          if (isLength(left)) {
            member = left;
            other = right;
          } else if (isLength(right)) {
            member = right;
            other = left;
            op = FLIP[op] ?? op;
          } else return;
          const { sourceCode } = context;
          const scope = sourceCode.getScope(node);
          const value = numberValue(other, scope);
          if (value === undefined || !Number.isFinite(value)) return;
          const receiver = unwrap(member.object);
          if (
            hasUnknownReceiver(receiver) ||
            isObjectLiteralBinding(receiver, scope) ||
            isShapeCheck(node, sourceCode.getText(receiver), (n) =>
              sourceCode.getText(n),
            )
          )
            return;
          const result = fixedResult(op, value);
          if (result === null) return;
          context.report({
            node,
            messageId: 'impossible',
            data: {
              prop: propertyName(member),
              result: String(result),
            },
          });
        },
      };
    },
  },
);
