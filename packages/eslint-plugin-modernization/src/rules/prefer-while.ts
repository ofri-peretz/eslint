/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'preferWhile';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-while.md';

export const preferWhile = createRule<RuleOptions, MessageIds>({
  name: 'prefer-while',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description: 'Prefer `while` over a `for` loop that has only a test',
    },
    messages: {
      preferWhile: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'for loop used as while',
        description:
          'A `for (; test; )` loop has no init and no update, which is what `while` says directly',
        severity: 'LOW',
        fix: 'Write `while (test) { … }`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      ForStatement(node: TSESTree.ForStatement) {
        if (node.init || node.update || !node.test) return;
        const test = node.test;
        context.report({
          node,
          messageId: 'preferWhile',
          fix(fixer) {
            const sc = context.sourceCode;
            const open = sc.getFirstToken(node, { skip: 1 })!; // `(`
            const close = sc.getTokenBefore(node.body)!; // `)`
            // comments inside the header would be lost
            if (
              sc
                .getCommentsInside(node)
                .some(
                  (c) =>
                    c.range[0] >= open.range[0] && c.range[1] <= close.range[1],
                )
            )
              return null;
            return fixer.replaceTextRange(
              [node.range[0], close.range[1]],
              `while (${sc.getText(test)})`,
            );
          },
        });
      },
    };
  },
});
