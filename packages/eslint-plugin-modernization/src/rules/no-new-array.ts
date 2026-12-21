/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  staticString,
} from '@interlace/eslint-devkit';

type MessageIds = 'noNewArray' | 'useLiteral' | 'useFrom';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/no-new-array.md';

export const noNewArray = createRule<RuleOptions, MessageIds>({
  name: 'no-new-array',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    hasSuggestions: true,
    docs: {
      url: DOCS,
      description: 'Disallow `new Array(x)` with a single argument',
    },
    messages: {
      noNewArray: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'ambiguous new Array(x)',
        description:
          '`new Array(x)` builds a sparse array of length x when x is a number and a one-element array otherwise, so one call has two meanings',
        severity: 'MEDIUM',
        fix: 'Use an array literal, or `Array.from({ length })` for a sized array',
        documentationLink: DOCS,
      }),
      useLiteral: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'use an array literal',
        description:
          'Write the argument as the only element of an array literal',
        severity: 'LOW',
        fix: 'Replace with `[value]`',
        documentationLink: DOCS,
      }),
      useFrom: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'use Array.from',
        description: 'Write a sized array with `Array.from({ length })`',
        severity: 'LOW',
        fix: 'Replace with `Array.from({ length: value })`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      NewExpression(node: TSESTree.NewExpression) {
        const callee = node.callee;
        if (
          callee.type !== AST_NODE_TYPES.Identifier ||
          callee.name !== 'Array' ||
          node.arguments.length !== 1
        )
          return;
        const arg = node.arguments[0]!;
        if (arg.type === AST_NODE_TYPES.SpreadElement) return;
        const text = context.sourceCode.getText(arg);
        // A number is not a string, so the template-literal spelling cannot reach this check
        const isNumber =
          arg.type === AST_NODE_TYPES.Literal && typeof arg.value === 'number';
        // A template literal is a string too, so it is as exact as a string literal
        const isOtherLiteral =
          (arg.type === AST_NODE_TYPES.Literal && !isNumber) ||
          staticString(arg) !== null;
        if (isOtherLiteral) {
          // A string, boolean, null or regex is never a length, so the literal is exact
          context.report({
            node,
            messageId: 'noNewArray',
            fix: (fixer) => fixer.replaceText(node, `[${text}]`),
          });
          return;
        }
        context.report({
          node,
          messageId: 'noNewArray',
          suggest: [
            ...(isNumber
              ? []
              : [
                  {
                    messageId: 'useLiteral' as const,
                    fix: (fixer: TSESLint.RuleFixer) =>
                      fixer.replaceText(node, `[${text}]`),
                  },
                ]),
            {
              messageId: 'useFrom' as const,
              fix: (fixer: TSESLint.RuleFixer) =>
                fixer.replaceText(node, `Array.from({ length: ${text} })`),
            },
          ],
        });
      },
    };
  },
});
