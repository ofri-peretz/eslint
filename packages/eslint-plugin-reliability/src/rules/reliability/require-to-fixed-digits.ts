/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: require-to-fixed-digits
 * `n.toFixed()` with no argument rounds to zero decimal places. That reads like
 * "format the number as it is", so a missing `2` in money or percentage code
 * goes unnoticed. Reported: a `.toFixed()` call with no arguments. The fix
 * writes the default out, `.toFixed(0)`, so the intent is explicit.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'missingDigits';
type RuleOptions = [];

export const requireToFixedDigits = createRule<RuleOptions, MessageIds>({
  name: 'require-to-fixed-digits',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/require-to-fixed-digits.md',
      description:
        'Require the digits argument of `Number#toFixed()`, so rounding to an integer is a visible choice',
    },
    messages: {
      missingDigits: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'toFixed() without digits',
        description:
          '`.toFixed()` with no argument rounds to 0 decimal places, which is easy to miss',
        severity: 'LOW',
        fix: 'Pass the number of digits, for example `.toFixed(2)`, or `.toFixed(0)` to keep integer rounding',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/require-to-fixed-digits.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (
          node.optional ||
          node.arguments.length > 0 ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          propertyName(callee) !== 'toFixed' ||
          // `new Big(x).toFixed()` is a decimal library whose default differs.
          callee.object.type === AST_NODE_TYPES.NewExpression
        )
          return;
        const closing = context.sourceCode.getLastToken(node)!;
        context.report({
          node: callee.property,
          messageId: 'missingDigits',
          fix: (fixer) => fixer.insertTextBefore(closing, '0'),
        });
      },
    };
  },
});
