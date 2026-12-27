/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-useless-logical-operand
 * `true && x`, `false || x`, `false && x` and `x || true`-style operands that a
 * boolean literal makes redundant. A literal on the right is only reported when
 * the left side is known to be boolean, because `x && true` is `true` or `x`
 * (not always `x`). Report-only.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';

type MessageIds = 'uselessOperand';
type RuleOptions = [];

/** `&&` is neutral for `true`, `||` is neutral for `false`. */
const IDENTITY = new Map<string, boolean>([
  ['&&', true],
  ['||', false],
]);

const BOOLEAN_OPERATORS = new Set<string>([
  '==',
  '!=',
  '===',
  '!==',
  '<',
  '<=',
  '>',
  '>=',
  'in',
  'instanceof',
]);

/** The value of a boolean literal (type wrappers stripped), else `null`. */
function booleanValue(node: TSESTree.Node): boolean | null {
  const inner = unwrapTypeSyntax(node);
  return inner.type === AST_NODE_TYPES.Literal &&
    typeof inner.value === 'boolean'
    ? inner.value
    : null;
}

/** `!x` and comparisons always produce a boolean. */
function isBooleanValued(node: TSESTree.Node): boolean {
  const inner = unwrapTypeSyntax(node);
  if (inner.type === AST_NODE_TYPES.UnaryExpression)
    return inner.operator === '!';
  if (inner.type === AST_NODE_TYPES.BinaryExpression)
    return BOOLEAN_OPERATORS.has(inner.operator);
  return false;
}

/** The node is only tested for truthiness: an `if` test, a `!` operand, … */
function isBooleanContext(node: TSESTree.Expression): boolean {
  const { parent } = node;
  switch (parent.type) {
    case AST_NODE_TYPES.IfStatement:
    case AST_NODE_TYPES.WhileStatement:
    case AST_NODE_TYPES.DoWhileStatement:
    case AST_NODE_TYPES.ForStatement:
    case AST_NODE_TYPES.ConditionalExpression:
      return parent.test === node;
    case AST_NODE_TYPES.UnaryExpression:
      return parent.operator === '!';
    default:
      return false;
  }
}

export const noUselessLogicalOperand = createRule<RuleOptions, MessageIds>({
  name: 'no-useless-logical-operand',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-logical-operand.md',
      description:
        'Disallow boolean literal operands that do not change the result of a logical expression',
    },
    messages: {
      uselessOperand: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless logical operand',
        description:
          'Boolean literal operand that never changes the result of the logical expression',
        severity: 'LOW',
        fix: 'Remove the literal operand and keep the other side',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-logical-operand.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      LogicalExpression(node: TSESTree.LogicalExpression) {
        const identity = IDENTITY.get(node.operator);
        if (identity === undefined) return;

        // `true && x`, `false || x`: the literal is neutral. `false && x`,
        // `true || x`: the literal decides and the right side never runs.
        const left = booleanValue(node.left);
        if (left !== null) {
          context.report({
            node: left === identity ? node.left : node.right,
            messageId: 'uselessOperand',
          });
          return;
        }

        if (booleanValue(node.right) !== identity) return;

        // `x && true` is `x` only when `x` is boolean, when only its
        // truthiness is read, or when another operand of the chain follows.
        const { parent } = node;
        const followedByMore =
          parent.type === AST_NODE_TYPES.LogicalExpression &&
          parent.operator === node.operator &&
          parent.left === node;
        if (
          isBooleanValued(node.left) ||
          isBooleanContext(node) ||
          followedByMore
        )
          context.report({ node: node.right, messageId: 'uselessOperand' });
      },
    };
  },
});
