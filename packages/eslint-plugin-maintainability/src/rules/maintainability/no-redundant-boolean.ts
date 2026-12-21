/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-redundant-boolean
 * A boolean literal in a comparison, a negation or a boolean-context logical operand.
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

// ponytail: booleans have one spelling; the string-literal audit does not apply.
const isBoolean = (node: TSESTree.Node): boolean =>
  node.type === AST_NODE_TYPES.Literal && typeof node.value === 'boolean';

/** The value of `node` is only tested for truthiness, or discarded. */
const isBooleanContext = (node: TSESTree.Node): boolean => {
  const parent = node.parent;
  switch (parent?.type) {
    case AST_NODE_TYPES.ExpressionStatement:
      return true;
    case AST_NODE_TYPES.IfStatement:
    case AST_NODE_TYPES.WhileStatement:
    case AST_NODE_TYPES.DoWhileStatement:
    case AST_NODE_TYPES.ForStatement:
    case AST_NODE_TYPES.ConditionalExpression:
      return parent.test === node;
    case AST_NODE_TYPES.UnaryExpression:
      return parent.operator === '!';
    case AST_NODE_TYPES.LogicalExpression:
      return isBooleanContext(parent);
    default:
      return false;
  }
};

export const noRedundantBoolean = createRule<RuleOptions, MessageIds>({
  name: 'no-redundant-boolean',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-redundant-boolean.md',
      description:
        'Disallow boolean literals in comparisons, negations and conditions',
    },
    messages: {
      redundantBoolean: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'redundant boolean literal',
        description:
          'This boolean literal does not change the result, or makes it constant',
        severity: 'LOW',
        fix: 'Drop the literal and use the other operand directly',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-redundant-boolean.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const report = (node: TSESTree.Node) =>
      context.report({ node, messageId: 'redundantBoolean' });
    return {
      BinaryExpression(node: TSESTree.BinaryExpression) {
        // === and !== against a literal are the strict spelling of the same idea.
        if (
          (node.operator === '==' || node.operator === '!=') &&
          (isBoolean(node.left) || isBoolean(node.right))
        )
          report(isBoolean(node.left) ? node.left : node.right);
      },
      UnaryExpression(node: TSESTree.UnaryExpression) {
        if (node.operator === '!' && isBoolean(node.argument))
          report(node.argument);
      },
      LogicalExpression(node: TSESTree.LogicalExpression) {
        if (!isBooleanContext(node)) return;
        if (isBoolean(node.left)) report(node.left);
        else if (isBoolean(node.right)) report(node.right);
      },
    };
  },
});
