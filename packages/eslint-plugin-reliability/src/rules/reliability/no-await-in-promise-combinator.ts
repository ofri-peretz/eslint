/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-await-in-promise-combinator
 * `Promise.all([await a(), await b()])`: each `await` settles before the
 * array is built, so the work runs one after another and the combinator gets
 * plain values. The concurrency it was written for never happens.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'awaitInCombinator';
type RuleOptions = [];

const COMBINATORS = new Set(['all', 'allSettled', 'any', 'race']);

/** The method name when `node` is `Promise.<combinator>(...)`, else null. */
export const promiseCombinator = (node: TSESTree.CallExpression) => {
  const callee = node.callee;
  if (
    callee.type !== AST_NODE_TYPES.MemberExpression ||
    callee.object.type !== AST_NODE_TYPES.Identifier ||
    callee.object.name !== 'Promise'
  )
    return null;
  const method = propertyName(callee);
  return method && COMBINATORS.has(method) ? method : null;
};

export const noAwaitInPromiseCombinator = createRule<RuleOptions, MessageIds>({
  name: 'no-await-in-promise-combinator',
  meta: {
    interop: {
      runtimes: ['eslint', 'oxlint'],
    },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-await-in-promise-combinator.md',
      description:
        'Disallow awaiting an element of the array passed to Promise.all, allSettled, any or race',
    },
    messages: {
      awaitInCombinator: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Await inside Promise.{{method}}',
        description:
          'This element is awaited before Promise.{{method}} runs, so the work is serial, not concurrent',
        severity: 'MEDIUM',
        fix: 'Pass the promise itself: drop the `await` inside the array',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-await-in-promise-combinator.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const method = promiseCombinator(node);
        const array = node.arguments[0];
        if (!method || array?.type !== AST_NODE_TYPES.ArrayExpression) return;
        for (const element of array.elements) {
          if (element?.type !== AST_NODE_TYPES.AwaitExpression) continue;
          context.report({
            node: element,
            messageId: 'awaitInCombinator',
            data: { method },
          });
        }
      },
    };
  },
});
