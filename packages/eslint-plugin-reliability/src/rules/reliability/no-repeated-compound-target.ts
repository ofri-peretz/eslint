/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-repeated-compound-target
 * `a += a + b` adds `a` twice: it is `a = a + a + b`. This is what is left
 * when `a = a + b` is half-converted to `a += b`. Reported: a compound
 * arithmetic or bitwise assignment whose right side uses the same operator
 * with the assignment target as its left operand (or, for the commutative
 * `+ * & | ^`, its right operand).
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'repeatedTarget' | 'dropTarget';
type RuleOptions = [];

const COMMUTATIVE = new Set(['+', '*', '&', '|', '^']);
const ARITHMETIC = new Set([
  ...COMMUTATIVE,
  '-',
  '/',
  '%',
  '**',
  '<<',
  '>>',
  '>>>',
]);

const TS_WRAPPERS = new Set<string>([
  AST_NODE_TYPES.TSAsExpression,
  AST_NODE_TYPES.TSNonNullExpression,
  AST_NODE_TYPES.TSSatisfiesExpression,
  AST_NODE_TYPES.TSTypeAssertion,
]);

/** `a as T`, `a!`, `a satisfies T`, `<T>a` are all `a` at run time. */
function unwrap(node: TSESTree.Node): TSESTree.Node {
  while (TS_WRAPPERS.has(node.type))
    node = (node as TSESTree.TSAsExpression).expression;
  return node;
}

/** `.x`, `['x']` and `.#x` as a comparable key; undefined for a computed expression. */
function staticKey(m: TSESTree.MemberExpression): string | undefined {
  const p = m.property;
  if (!m.computed)
    return p.type === AST_NODE_TYPES.PrivateIdentifier
      ? `#${p.name}`
      : (p as TSESTree.Identifier).name;
  return p.type === AST_NODE_TYPES.Literal ? String(p.value) : undefined;
}

/** Same plain reference: `a`, `this.a`, `a.b.c`, `a[0]`, `a['k']`, `a.k`, `this.#k`. */
function sameReference(x: TSESTree.Node, y: TSESTree.Node): boolean {
  const a = unwrap(x);
  const b = unwrap(y);
  if (a.type !== b.type) return false;
  switch (a.type) {
    case AST_NODE_TYPES.Identifier:
      return a.name === (b as TSESTree.Identifier).name;
    case AST_NODE_TYPES.ThisExpression:
      return true;
    case AST_NODE_TYPES.MemberExpression: {
      // `a?.b` is a ChainExpression, never matched here.
      const m = b as TSESTree.MemberExpression;
      if (!sameReference(a.object, m.object)) return false;
      const ka = staticKey(a);
      const kb = staticKey(m);
      if (ka !== undefined || kb !== undefined) return ka === kb;
      return sameReference(a.property, m.property);
    }
    default:
      return false;
  }
}

const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-repeated-compound-target.md';

export const noRepeatedCompoundTarget = createRule<RuleOptions, MessageIds>({
  name: 'no-repeated-compound-target',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    hasSuggestions: true,
    docs: {
      url: DOC,
      description:
        'Disallow `a += a + b`, where the compound assignment applies the target twice',
    },
    messages: {
      repeatedTarget: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Repeated compound target',
        description:
          '`{{op}}=` already applies the target, so repeating it on the right applies it twice',
        severity: 'HIGH',
        fix: 'Drop the target from the right side',
        documentationLink: DOC,
      }),
      dropTarget: 'Remove the repeated target from the right side',
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      AssignmentExpression(node: TSESTree.AssignmentExpression) {
        const op = node.operator.slice(0, -1);
        const rhs = node.right;
        if (
          !ARITHMETIC.has(op) ||
          rhs.type !== AST_NODE_TYPES.BinaryExpression ||
          rhs.operator !== op
        )
          return;
        let other: TSESTree.Node;
        if (sameReference(node.left, rhs.left)) other = rhs.right;
        else if (COMMUTATIVE.has(op) && sameReference(node.left, rhs.right))
          other = rhs.left;
        else return;
        const { sourceCode } = context;
        const keepsComments =
          sourceCode.getCommentsInside(rhs).length ===
          sourceCode.getCommentsInside(other).length;
        context.report({
          node,
          messageId: 'repeatedTarget',
          data: { op },
          suggest: keepsComments
            ? [
                {
                  messageId: 'dropTarget',
                  fix: (fixer) =>
                    fixer.replaceText(rhs, sourceCode.getText(other)),
                },
              ]
            : [],
        });
      },
    };
  },
});
