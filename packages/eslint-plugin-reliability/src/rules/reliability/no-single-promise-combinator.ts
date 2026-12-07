/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-single-promise-combinator
 * `Promise.all([p])` with one literal element: the combinator adds a tick and
 * wraps the result in an array, and `await Promise.all([p])` reads as if it
 * waited for more than one thing. `allSettled` is left alone: it changes
 * the result shape, not just the wrapping.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import { promiseCombinator } from './no-await-in-promise-combinator';

type MessageIds = 'singleCombinator';
type RuleOptions = [];

const SINGLE = new Set(['all', 'any', 'race']);

export const noSinglePromiseCombinator = createRule<RuleOptions, MessageIds>({
  name: 'no-single-promise-combinator',
  meta: {
    interop: {
      runtimes: ['eslint', 'oxlint'],
    },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-single-promise-combinator.md',
      description:
        'Disallow Promise.all, any or race over an array literal of one element',
    },
    messages: {
      singleCombinator: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Promise.{{method}} of one',
        description:
          'Promise.{{method}} over a single element waits for exactly that one promise',
        severity: 'LOW',
        fix: 'Await the element directly; for Promise.all, wrap the result in [] if an array is needed',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-single-promise-combinator.md',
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
        if (
          !method ||
          !SINGLE.has(method) ||
          array?.type !== AST_NODE_TYPES.ArrayExpression ||
          array.elements.length !== 1 ||
          !array.elements[0] ||
          array.elements[0].type === AST_NODE_TYPES.SpreadElement
        )
          return;
        context.report({
          node: array,
          messageId: 'singleCombinator',
          data: { method },
        });
      },
    };
  },
});
