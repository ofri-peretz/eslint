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

type MessageIds = 'preferShorthand' | 'useShorthand';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-promise-shorthand.md';

export const preferPromiseShorthand = createRule<RuleOptions, MessageIds>({
  name: 'prefer-promise-shorthand',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    hasSuggestions: true,
    docs: {
      url: DOCS,
      description:
        'Prefer `Promise.resolve(x)` / `Promise.reject(x)` over a Promise whose executor only settles it',
    },
    messages: {
      preferShorthand: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Promise executor only settles',
        description:
          '`new Promise` whose executor does nothing but call `{{settle}}` has a shorthand',
        severity: 'LOW',
        fix: 'Use `Promise.{{method}}(value)`',
        documentationLink: DOCS,
      }),
      useShorthand: 'Replace with Promise.{{method}}(…)',
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      NewExpression(node: TSESTree.NewExpression) {
        if (
          node.callee.type !== AST_NODE_TYPES.Identifier ||
          node.callee.name !== 'Promise'
        )
          return;
        const executor =
          node.arguments.length === 1 ? node.arguments[0] : undefined;
        if (
          executor?.type !== AST_NODE_TYPES.ArrowFunctionExpression &&
          executor?.type !== AST_NODE_TYPES.FunctionExpression
        )
          return;
        if (executor.async || executor.generator) return;

        // the one call the executor makes
        let call: TSESTree.Expression | null = null;
        if (executor.body.type === AST_NODE_TYPES.BlockStatement) {
          const only = executor.body.body;
          if (
            only.length === 1 &&
            only[0].type === AST_NODE_TYPES.ExpressionStatement
          )
            call = only[0].expression;
        } else call = executor.body;
        if (
          call?.type !== AST_NODE_TYPES.CallExpression ||
          call.callee.type !== AST_NODE_TYPES.Identifier
        )
          return;
        if (
          call.arguments.length !== 1 ||
          call.arguments[0].type === AST_NODE_TYPES.SpreadElement
        )
          return;

        const [resolveParam, rejectParam] = executor.params;
        const callee = call.callee.name;
        const method =
          resolveParam?.type === AST_NODE_TYPES.Identifier &&
          resolveParam.name === callee
            ? 'resolve'
            : rejectParam?.type === AST_NODE_TYPES.Identifier &&
                rejectParam.name === callee
              ? 'reject'
              : null;
        if (!method) return;

        const arg = call.arguments[0];
        // the argument must not use the executor's own parameters
        const params = new Set(
          executor.params.map((p) =>
            p.type === AST_NODE_TYPES.Identifier ? p.name : '',
          ),
        );
        const text = context.sourceCode.getText(arg);
        if (
          [...params].some(
            (p) => p && new RegExp(`(?<![\\w$.])${p}(?![\\w$])`).test(text),
          )
        )
          return;

        context.report({
          node,
          messageId: 'preferShorthand',
          data: { settle: callee, method },
          suggest: [
            {
              messageId: 'useShorthand',
              data: { method },
              fix: (fixer) =>
                fixer.replaceText(node, `Promise.${method}(${text})`),
            },
          ],
        });
      },
    };
  },
});
