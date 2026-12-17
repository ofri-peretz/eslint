/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-nested-assignment
 * An assignment used as a value inside a larger expression.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'nestedAssignment';
type RuleOptions = [];

const COMPARISONS = new Set(['==', '!=', '===', '!==', '<', '<=', '>', '>=']);

const isLoopTest = (node: TSESTree.Node): boolean => {
  const parent = node.parent;
  return (
    (parent?.type === AST_NODE_TYPES.WhileStatement ||
      parent?.type === AST_NODE_TYPES.DoWhileStatement ||
      parent?.type === AST_NODE_TYPES.ForStatement) &&
    parent.test === node
  );
};

/** True when the assignment at `node` is a plain statement-level (or idiom) use. */
const isAllowed = (node: TSESTree.AssignmentExpression): boolean => {
  const parent = node.parent;
  switch (parent?.type) {
    case AST_NODE_TYPES.ExpressionStatement:
    case AST_NODE_TYPES.SequenceExpression:
    case AST_NODE_TYPES.ArrowFunctionExpression:
      return (
        parent.type !== AST_NODE_TYPES.ArrowFunctionExpression ||
        parent.body === node
      );
    case AST_NODE_TYPES.AssignmentExpression:
      return parent.right === node;
    case AST_NODE_TYPES.VariableDeclarator:
      return parent.init === node;
    case AST_NODE_TYPES.ForStatement:
      return (
        parent.init === node || parent.test === node || parent.update === node
      );
    case AST_NODE_TYPES.WhileStatement:
    case AST_NODE_TYPES.DoWhileStatement:
      return parent.test === node;
    case AST_NODE_TYPES.LogicalExpression:
      // `a || (a = 0)`: the right operand of a logical statement.
      return (
        parent.right === node &&
        parent.parent?.type === AST_NODE_TYPES.ExpressionStatement
      );
    case AST_NODE_TYPES.BinaryExpression:
      // `while ((line = next()) !== null)`
      return COMPARISONS.has(parent.operator) && isLoopTest(parent);
    default:
      return false;
  }
};

export const noNestedAssignment = createRule<RuleOptions, MessageIds>({
  name: 'no-nested-assignment',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-nested-assignment.md',
      description: 'Disallow assignments inside sub-expressions',
    },
    messages: {
      nestedAssignment: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'assignment inside an expression',
        description:
          'This assignment is used as a value inside a larger expression, which is easy to read as a comparison',
        severity: 'MEDIUM',
        fix: 'Move the assignment to its own statement',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-nested-assignment.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      AssignmentExpression(node: TSESTree.AssignmentExpression) {
        if (!isAllowed(node))
          context.report({ node, messageId: 'nestedAssignment' });
      },
    };
  },
});
