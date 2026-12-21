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
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'preferDateNow';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-date-now.md';

function isNewDate(node: TSESTree.Node): boolean {
  return (
    node.type === AST_NODE_TYPES.NewExpression &&
    node.callee.type === AST_NODE_TYPES.Identifier &&
    node.callee.name === 'Date' &&
    node.arguments.length === 0
  );
}
const TIMESTAMP_METHODS = new Set(['getTime', 'valueOf']);

export const preferDateNow = createRule<RuleOptions, MessageIds>({
  name: 'prefer-date-now',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Prefer `Date.now()` over creating a `Date` object only to read its timestamp',
    },
    messages: {
      preferDateNow: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'timestamp read through a throwaway Date',
        description:
          '`new Date().getTime()`, `+new Date()` and `Number(new Date())` allocate a Date just to read the clock; `Date.now()` returns it directly',
        severity: 'LOW',
        fix: 'Replace with `Date.now()`',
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
        const viaMethod =
          callee.type === AST_NODE_TYPES.MemberExpression &&
          !callee.optional &&
          !node.optional &&
          TIMESTAMP_METHODS.has(propertyName(callee) ?? '') &&
          node.arguments.length === 0 &&
          isNewDate(callee.object);
        const viaNumber =
          callee.type === AST_NODE_TYPES.Identifier &&
          callee.name === 'Number' &&
          node.arguments.length === 1 &&
          isNewDate(node.arguments[0]!);
        if (!viaMethod && !viaNumber) return;
        context.report({
          node,
          messageId: 'preferDateNow',
          fix: (fixer) => fixer.replaceText(node, 'Date.now()'),
        });
      },
      UnaryExpression(node: TSESTree.UnaryExpression) {
        if (node.operator !== '+' || !isNewDate(node.argument)) return;
        context.report({
          node,
          messageId: 'preferDateNow',
          fix: (fixer) => fixer.replaceText(node, 'Date.now()'),
        });
      },
    };
  },
});
