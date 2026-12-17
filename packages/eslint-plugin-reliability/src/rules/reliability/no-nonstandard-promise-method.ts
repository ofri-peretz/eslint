/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-nonstandard-promise-method
 * `Promise.done()`, `Promise.prototype.fail` and the like exist only in a
 * userland library or a polyfill: the code breaks on a runtime that has the
 * native `Promise` alone. Reported: a `Promise.<name>` member that is not a
 * standard static (`all`, `allSettled`, `any`, `race`, `reject`,
 * `resolve`, `try`, `withResolvers`, `prototype`, `name`, `length`),
 * and a `Promise.prototype.<name>` that is not `then`, `catch`, `finally` or
 * `constructor`. A computed key that is not a string is skipped.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'nonStandard';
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
  'prototype',
  'name',
  'length',
]);
const INSTANCE = new Set(['then', 'catch', 'finally', 'constructor']);

export const noNonstandardPromiseMethod = createRule<RuleOptions, MessageIds>({
  name: 'no-nonstandard-promise-method',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-nonstandard-promise-method.md',
      description:
        'Disallow a non-standard `Promise` static or prototype method, which only a library or polyfill provides',
    },
    messages: {
      nonStandard: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Non-standard Promise method',
        description:
          '`{{name}}` is not part of the Promise specification, so it exists only where a library or polyfill adds it',
        severity: 'MEDIUM',
        fix: 'Use the standard API (`then`, `catch`, `finally`, `Promise.all` ...), or move the library call behind its own wrapper',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-nonstandard-promise-method.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      MemberExpression(node: TSESTree.MemberExpression) {
        if (
          node.object.type !== AST_NODE_TYPES.Identifier ||
          node.object.name !== 'Promise'
        )
          return;
        const name = propertyName(node);
        if (name === null) return;
        if (name !== 'prototype') {
          if (!STATICS.has(name))
            context.report({
              node,
              messageId: 'nonStandard',
              data: { name: `Promise.${name}` },
            });
          return;
        }
        const parent = node.parent;
        if (
          parent.type !== AST_NODE_TYPES.MemberExpression ||
          parent.object !== node
        )
          return;
        const method = propertyName(parent);
        if (method !== null && !INSTANCE.has(method))
          context.report({
            node: parent,
            messageId: 'nonStandard',
            data: { name: `Promise.prototype.${method}` },
          });
      },
    };
  },
});
