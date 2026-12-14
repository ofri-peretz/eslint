/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-async-finally-callback
 * `promise.finally(async () => { ... })` waits for the callback's promise, so
 * the chain settles late, and if the callback rejects that rejection replaces
 * the original result: a successful request becomes a failure from cleanup
 * code. Reported: an async (non-generator) function passed to `.finally()`,
 * inline or through a local function or const bound to one.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  followConst,
  formatLLMMessage,
  MessageIcons,
  propertyName,
  variableOf,
} from '@interlace/eslint-devkit';

type MessageIds = 'asyncFinally';
type RuleOptions = [];

const isAsyncFn = (n: TSESTree.Node | undefined): boolean =>
  (n?.type === AST_NODE_TYPES.ArrowFunctionExpression ||
    n?.type === AST_NODE_TYPES.FunctionExpression ||
    n?.type === AST_NODE_TYPES.FunctionDeclaration) &&
  n.async &&
  !n.generator;

export const noAsyncFinallyCallback = createRule<RuleOptions, MessageIds>({
  name: 'no-async-finally-callback',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-async-finally-callback.md',
      description:
        'Disallow an async function as a `Promise#finally()` callback, whose rejection replaces the original result',
    },
    messages: {
      asyncFinally: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Async finally callback',
        description:
          '`.finally()` waits for this async callback, and its rejection replaces the promise result',
        severity: 'MEDIUM',
        fix: 'Make the callback synchronous, or move the async cleanup into a `try { await ... } finally { ... }` block',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-async-finally-callback.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    function resolves(arg: TSESTree.Node): boolean {
      const n = followConst(arg, context.sourceCode);
      if (n.type !== AST_NODE_TYPES.Identifier) return isAsyncFn(n);
      const variable = variableOf(n, context.sourceCode);
      return variable?.defs.length === 1 && isAsyncFn(variable.defs[0]!.node);
    }
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        const [callback] = node.arguments;
        if (
          !callback ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          propertyName(callee) !== 'finally'
        )
          return;
        if (resolves(callback))
          context.report({ node: callback, messageId: 'asyncFinally' });
      },
    };
  },
});
