/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-redundant-boolean-literal
 * Comparing with `true` / `false`, or combining a condition with a literal
 * boolean through `&&` / `||`, says nothing a plain condition would not.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'redundantBoolean';
type RuleOptions = [];

const isBool = (n: TSESTree.Node): n is TSESTree.BooleanLiteral =>
  n.type === AST_NODE_TYPES.Literal && (n.value === true || n.value === false);

export const noRedundantBooleanLiteral = createRule<RuleOptions, MessageIds>({
  name: 'no-redundant-boolean-literal',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-redundant-boolean-literal.md',
      description:
        'Disallow boolean literals in comparisons, logical expressions and negations that add nothing',
    },
    messages: {
      redundantBoolean: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Redundant boolean literal',
        description:
          'The literal `{{value}}` does not change what this evaluates to',
        severity: 'LOW',
        fix: 'Drop the literal and use the other operand directly (negate it with ! if needed)',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-redundant-boolean-literal.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const flag = (node: TSESTree.BooleanLiteral) =>
      context.report({
        node,
        messageId: 'redundantBoolean',
        data: { value: String(node.value) },
      });
    return {
      BinaryExpression(node: TSESTree.BinaryExpression) {
        if (node.operator !== '==' && node.operator !== '!=') return;
        if (isBool(node.left)) flag(node.left);
        if (isBool(node.right)) flag(node.right);
      },
      LogicalExpression(node: TSESTree.LogicalExpression) {
        if (node.operator === '??') return;
        if (isBool(node.left)) flag(node.left);
        if (node.operator === '&&' && isBool(node.right)) flag(node.right);
        // `x || true` and `x || false` only mean something as a value, so only a condition is reported.
        const parent = node.parent;
        if (
          node.operator === '||' &&
          isBool(node.right) &&
          (parent.type === AST_NODE_TYPES.IfStatement ||
            (parent.type === AST_NODE_TYPES.ConditionalExpression &&
              parent.test === node))
        )
          flag(node.right);
      },
      UnaryExpression(node: TSESTree.UnaryExpression) {
        if (node.operator === '!' && isBool(node.argument)) flag(node.argument);
      },
    };
  },
});
