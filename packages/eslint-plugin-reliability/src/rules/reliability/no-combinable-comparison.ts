/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-combinable-comparison
 * `a === b || a < b` is `a <= b`, and `a <= b && a >= b` is `a === b`. Two
 * comparisons of the same operands that reduce to one hide the boundary the
 * code means, and a typo in either half (`a < b || a > b` for `a !== b`) is
 * hard to see. Reported: an `||` / `&&` of two comparisons on the same pair of
 * references (in either order) that one operator expresses. Operands must be
 * side-effect-free references or literals, so calls are never merged.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';

type MessageIds = 'combinable';
type RuleOptions = [];

const COMPARISONS = new Set(['<', '<=', '>', '>=', '===', '!==']);
const FLIP: Record<string, string> = {
  '<': '>',
  '<=': '>=',
  '>': '<',
  '>=': '<=',
  '===': '===',
  '!==': '!==',
};
// `<logical> <left op> <right op>` → the single operator, both orders.
const REDUCTIONS = new Map<string, string>();
for (const [logical, a, b, result] of [
  ['||', '===', '<', '<='],
  ['||', '===', '>', '>='],
  ['||', '<', '>', '!=='],
  ['&&', '<=', '>=', '==='],
  ['&&', '<=', '!==', '<'],
  ['&&', '>=', '!==', '>'],
] as const) {
  REDUCTIONS.set(`${logical} ${a} ${b}`, result);
  REDUCTIONS.set(`${logical} ${b} ${a}`, result);
}

/** Same identifier, literal, `this` or member chain (`a?.b` arrives as a ChainExpression and never matches). */
function same(x: TSESTree.Node, y: TSESTree.Node): boolean {
  const a = unwrapTypeSyntax(x);
  const b = unwrapTypeSyntax(y);
  if (a.type !== b.type) return false;
  switch (a.type) {
    case AST_NODE_TYPES.Identifier:
      return a.name === (b as TSESTree.Identifier).name;
    case AST_NODE_TYPES.Literal:
      // A RegExp is an object: `<=` compares its string, `===` its identity.
      return !('regex' in a) && a.raw === (b as TSESTree.Literal).raw;
    case AST_NODE_TYPES.ThisExpression:
      return true;
    case AST_NODE_TYPES.MemberExpression: {
      const m = b as TSESTree.MemberExpression;
      const name = propertyName(a);
      const sameKey =
        name === null
          ? a.computed && m.computed && same(a.property, m.property)
          : name === propertyName(m);
      return sameKey && same(a.object, m.object);
    }
    default:
      return false;
  }
}

const asComparison = (n: TSESTree.Node): TSESTree.BinaryExpression | null => {
  const e = unwrapTypeSyntax(n);
  return e.type === AST_NODE_TYPES.BinaryExpression &&
    COMPARISONS.has(e.operator)
    ? e
    : null;
};

export const noCombinableComparison = createRule<RuleOptions, MessageIds>({
  name: 'no-combinable-comparison',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-combinable-comparison.md',
      description:
        'Disallow two comparisons of the same operands that one comparison operator expresses',
    },
    messages: {
      combinable: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Combinable comparisons',
        description:
          'These two comparisons of the same operands are `{{replacement}}`',
        severity: 'LOW',
        fix: 'Replace both comparisons with `{{replacement}}`',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-combinable-comparison.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      LogicalExpression(node: TSESTree.LogicalExpression) {
        if (node.operator === '??') return;
        const left = asComparison(node.left);
        const right = asComparison(node.right);
        if (!left || !right) return;
        let rightOp: string;
        if (same(left.left, right.left) && same(left.right, right.right))
          rightOp = right.operator;
        else if (same(left.left, right.right) && same(left.right, right.left))
          rightOp = FLIP[right.operator]!;
        else return;
        const op = REDUCTIONS.get(
          `${node.operator} ${left.operator} ${rightOp}`,
        );
        if (!op) return;
        const text = (n: TSESTree.Node) => context.sourceCode.getText(n);
        context.report({
          node,
          messageId: 'combinable',
          data: { replacement: `${text(left.left)} ${op} ${text(left.right)}` },
        });
      },
    };
  },
});
