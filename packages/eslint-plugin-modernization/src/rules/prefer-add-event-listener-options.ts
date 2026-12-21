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
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'preferOptions';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-add-event-listener-options.md';

export const preferAddEventListenerOptions = createRule<
  RuleOptions,
  MessageIds
>({
  name: 'prefer-add-event-listener-options',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Prefer an options object over a boolean in `.addEventListener()`',
    },
    messages: {
      preferOptions: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'boolean useCapture argument',
        description:
          'A bare `true` or `false` as the third argument of `.addEventListener()` hides what it means and leaves no room for `passive`, `once` or `signal`',
        severity: 'LOW',
        fix: 'Write `{ capture: true }` (or `{ capture: false }`)',
        documentationLink: DOCS,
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
          callee.type !== 'MemberExpression' ||
          propertyName(callee) !== 'addEventListener'
        )
          return;
        // a fourth argument is the non-standard `wantsUntrusted`: leave it alone
        if (node.arguments.length !== 3) return;
        if (node.arguments.some((a) => a.type === 'SpreadElement')) return;
        const third = node.arguments[2];
        if (third.type !== 'Literal' || typeof third.value !== 'boolean')
          return;
        context.report({
          node: third,
          messageId: 'preferOptions',
          fix: (fixer) =>
            fixer.replaceText(third, `{ capture: ${String(third.value)} }`),
        });
      },
    };
  },
});
