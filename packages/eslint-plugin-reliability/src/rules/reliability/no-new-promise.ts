/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-new-promise
 * `new Promise(executor)` wraps a callback API by hand, and every hand-written
 * executor is a place to forget a `reject`, settle twice or throw after
 * settling. Reported: every `new Promise(...)`. Code that is itself the
 * wrapper (a `promisify` helper) turns the rule off for that file; the rule is
 * not in the recommended preset.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'newPromise';
type RuleOptions = [];

export const noNewPromise = createRule<RuleOptions, MessageIds>({
  name: 'no-new-promise',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-new-promise.md',
      description:
        'Disallow creating a promise with `new Promise()` outside of utility code that wraps a callback API',
    },
    messages: {
      newPromise: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'new Promise()',
        description:
          'A hand-written executor can forget to reject, settle twice or throw after settling',
        severity: 'LOW',
        fix: 'Use `async` functions, `Promise.resolve()` / `Promise.reject()`, or `util.promisify()`; keep `new Promise()` in one small wrapper',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-new-promise.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      NewExpression(node: TSESTree.NewExpression) {
        if (
          node.callee.type === AST_NODE_TYPES.Identifier &&
          node.callee.name === 'Promise'
        )
          context.report({ node, messageId: 'newPromise' });
      },
    };
  },
});
