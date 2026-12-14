/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-literal-call
 * Calling a literal (`'abc'()`, `42()`, `/re/()`, `null()`) always throws a
 * TypeError at runtime. Usually a missing operator or a stray parenthesis, as
 * in `'a' ('b')` or a template that lost its tag.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'literalCall';
type RuleOptions = [];

export const noLiteralCall = createRule<RuleOptions, MessageIds>({
  name: 'no-literal-call',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-literal-call.md',
      description: 'Disallow calling a literal as if it were a function',
    },
    messages: {
      literalCall: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Literal called as a function',
        description:
          '`{{text}}` is a literal and is not callable, this throws a TypeError',
        severity: 'MEDIUM',
        fix: 'Remove the call, or add the missing operator or tag before the parentheses',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-literal-call.md',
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
          callee.type !== AST_NODE_TYPES.Literal &&
          callee.type !== AST_NODE_TYPES.TemplateLiteral
        )
          return;
        context.report({
          node: callee,
          messageId: 'literalCall',
          data: { text: context.sourceCode.getText(callee) },
        });
      },
    };
  },
});
