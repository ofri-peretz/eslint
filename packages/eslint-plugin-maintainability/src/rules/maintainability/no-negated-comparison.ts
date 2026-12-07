/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-negated-comparison
 * `!(a === b)` is `a !== b`; the negation makes the reader flip the
 * operator in their head. Only equality operators are reported: `!(a < b)`
 * is not `a >= b` when either side is NaN.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'negatedComparison';
type RuleOptions = [];

const INVERSE: Record<string, string> = {
  '===': '!==',
  '!==': '===',
  '==': '!=',
  '!=': '==',
};

export const noNegatedComparison = createRule<RuleOptions, MessageIds>({
  name: 'no-negated-comparison',
  meta: {
    interop: {
      runtimes: ['eslint', 'oxlint'],
    },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-negated-comparison.md',
      description: 'Disallow negating an equality comparison',
    },
    messages: {
      negatedComparison: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Negated comparison',
        description: '!(a {{operator}} b) reads as a double negative',
        severity: 'LOW',
        fix: 'Use the inverse operator: a {{inverse}} b',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-negated-comparison.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      UnaryExpression(node: TSESTree.UnaryExpression) {
        const argument = node.argument;
        if (
          node.operator !== '!' ||
          argument.type !== AST_NODE_TYPES.BinaryExpression ||
          !(argument.operator in INVERSE)
        )
          return;
        context.report({
          node,
          messageId: 'negatedComparison',
          data: {
            operator: argument.operator,
            inverse: INVERSE[argument.operator],
          },
        });
      },
    };
  },
});
