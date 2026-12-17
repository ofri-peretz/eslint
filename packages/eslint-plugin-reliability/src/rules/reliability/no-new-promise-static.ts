/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-new-promise-static
 * `new Promise.resolve(x)` constructs with a static method as the constructor:
 * it throws `TypeError: Promise.resolve is not a constructor` at runtime.
 * Reported: `new Promise.<static>(...)` for every Promise static (`all`,
 * `allSettled`, `any`, `race`, `reject`, `resolve`, `try`,
 * `withResolvers`). The fix drops the `new`.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'newStatic';
type RuleOptions = [];

const STATICS = new Set([
  'all',
  'allSettled',
  'any',
  'race',
  'reject',
  'resolve',
  'try',
  'withResolvers',
]);

export const noNewPromiseStatic = createRule<RuleOptions, MessageIds>({
  name: 'no-new-promise-static',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    fixable: 'code',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-new-promise-static.md',
      description:
        'Disallow calling `new` on a Promise static method, which throws a TypeError',
    },
    messages: {
      newStatic: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'new on Promise.{{name}}()',
        description:
          '`Promise.{{name}}` is a static method, not a constructor: `new` on it throws a TypeError',
        severity: 'HIGH',
        fix: 'Remove `new`: `Promise.{{name}}(...)`',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-new-promise-static.md',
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
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.object.type !== AST_NODE_TYPES.Identifier ||
          callee.object.name !== 'Promise'
        )
          return;
        const name = propertyName(callee);
        if (name === null || !STATICS.has(name)) return;
        const { sourceCode } = context;
        const prefix = sourceCode.text.slice(node.range[0], callee.range[0]);
        const open = sourceCode.getTokenAfter(callee);
        const fixable =
          /^new\s+$/.test(prefix) && open !== null && open.value === '(';
        context.report({
          node,
          messageId: 'newStatic',
          data: { name },
          fix: fixable
            ? (fixer) => fixer.removeRange([node.range[0], callee.range[0]])
            : null,
        });
      },
    };
  },
});
