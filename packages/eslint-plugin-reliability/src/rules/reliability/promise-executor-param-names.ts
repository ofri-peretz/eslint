/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: promise-executor-param-names
 * `new Promise((reject, resolve) => ...)` swaps the settlers: the code reads
 * correctly and settles the wrong way. Reported: an inline executor whose first
 * parameter is a plain name other than `resolve` / `_resolve`, or whose second
 * is a plain name other than `reject` / `_reject`. Destructured and default
 * parameters, and an executor passed by reference, are skipped.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'resolveName' | 'rejectName';
type RuleOptions = [];

// @vocabulary eslint-plugin-promise param-names: the leading underscore marks an unused parameter.
const RESOLVE_NAMES = new Set(['resolve', '_resolve']);
const REJECT_NAMES = new Set(['reject', '_reject']);

export const promiseExecutorParamNames = createRule<RuleOptions, MessageIds>({
  name: 'promise-executor-param-names',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/promise-executor-param-names.md',
      description:
        'Enforce `resolve` and `reject` as the parameter names, in that order, of a `new Promise()` executor',
    },
    messages: {
      resolveName: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Promise executor parameter name',
        description:
          'The first executor parameter is the resolver and must be named `resolve`',
        severity: 'LOW',
        fix: 'Rename it to `resolve` (or `_resolve` when unused)',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/promise-executor-param-names.md',
      }),
      rejectName: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Promise executor parameter name',
        description:
          'The second executor parameter is the rejecter and must be named `reject`',
        severity: 'LOW',
        fix: 'Rename it to `reject` (or `_reject` when unused)',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/promise-executor-param-names.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      NewExpression(node: TSESTree.NewExpression) {
        const [executor] = node.arguments;
        if (
          node.callee.type !== AST_NODE_TYPES.Identifier ||
          node.callee.name !== 'Promise' ||
          node.arguments.length !== 1 ||
          (executor!.type !== AST_NODE_TYPES.ArrowFunctionExpression &&
            executor!.type !== AST_NODE_TYPES.FunctionExpression)
        )
          return;
        const [resolver, rejecter] = executor!.params;
        if (
          resolver?.type === AST_NODE_TYPES.Identifier &&
          !RESOLVE_NAMES.has(resolver.name)
        )
          context.report({ node: resolver, messageId: 'resolveName' });
        if (
          rejecter?.type === AST_NODE_TYPES.Identifier &&
          !REJECT_NAMES.has(rejecter.name)
        )
          context.report({ node: rejecter, messageId: 'rejectName' });
      },
    };
  },
});
