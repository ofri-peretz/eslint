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
} from '@interlace/eslint-devkit';

type MessageIds = 'throwNewError';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/throw-new-error.md';

const BUILT_IN_ERRORS = new Set([
  'Error',
  'AggregateError',
  'EvalError',
  'RangeError',
  'ReferenceError',
  'SyntaxError',
  'TypeError',
  'URIError',
]);

export const throwNewError = createRule<RuleOptions, MessageIds>({
  name: 'throw-new-error',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description: 'Require `new` when throwing a built-in error',
    },
    messages: {
      throwNewError: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'error thrown without new',
        description:
          '`throw Error(…)` works for built-ins but hides that an error object is constructed, and fails for classes',
        severity: 'LOW',
        fix: 'Write `throw new Error(…)`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      ThrowStatement(node: TSESTree.ThrowStatement) {
        const argument = node.argument;
        if (
          argument.type !== AST_NODE_TYPES.CallExpression ||
          argument.optional ||
          argument.callee.type !== AST_NODE_TYPES.Identifier ||
          !BUILT_IN_ERRORS.has(argument.callee.name)
        )
          return;
        context.report({
          node: argument,
          messageId: 'throwNewError',
          fix: (fixer) => fixer.insertTextBefore(argument, 'new '),
        });
      },
    };
  },
});
