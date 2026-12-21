/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unnecessary-boolean-comparison
 * `isOk === true` or `!done === false` compares a value that is already a
 * boolean against a boolean literal. Only expressions that are syntactically
 * boolean are reported (a negation or a comparison), so no type information
 * is needed. Report-only.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'booleanComparison';
type RuleOptions = [];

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

function isBooleanLiteral(node: TSESTree.Node): boolean {
  return (
    node.type === AST_NODE_TYPES.Literal && typeof node.value === 'boolean'
  );
}

/** `!x` and comparisons always produce a boolean. */
function isBooleanValued(node: TSESTree.Node): boolean {
  if (node.type === AST_NODE_TYPES.UnaryExpression)
    return node.operator === '!';
  if (node.type === AST_NODE_TYPES.BinaryExpression)
    return BOOLEAN_OPERATORS.has(node.operator);
  return false;
}

export const noUnnecessaryBooleanComparison = createRule<
  RuleOptions,
  MessageIds
>({
  name: 'no-unnecessary-boolean-comparison',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-boolean-comparison.md',
      description:
        'Disallow strict comparison of a boolean expression against a boolean literal',
    },
    messages: {
      booleanComparison: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unnecessary boolean comparison',
        description: 'Boolean expression compared against a boolean literal',
        severity: 'LOW',
        fix: 'Use the expression directly, or negate it instead of comparing to false',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-boolean-comparison.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      BinaryExpression(node: TSESTree.BinaryExpression) {
        if (node.operator !== '===' && node.operator !== '!==') return;
        const leftIsLiteral = isBooleanLiteral(node.left);
        if (leftIsLiteral === isBooleanLiteral(node.right)) return;
        const expression = leftIsLiteral ? node.right : node.left;
        if (isBooleanValued(expression))
          context.report({ node, messageId: 'booleanComparison' });
      },
    };
  },
});
