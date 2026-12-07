/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-inline-listener-removal
 * `el.removeEventListener('click', () => go())` or `(..., this.go.bind(this))`
 * builds a new function that was never added, so nothing is removed and the
 * original listener keeps firing.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'inlineListenerRemoval';
type RuleOptions = [];

const isFresh = (node: TSESTree.Node) =>
  node.type === AST_NODE_TYPES.FunctionExpression ||
  node.type === AST_NODE_TYPES.ArrowFunctionExpression ||
  (node.type === AST_NODE_TYPES.CallExpression &&
    node.callee.type === AST_NODE_TYPES.MemberExpression &&
    propertyName(node.callee) === 'bind');

export const noInlineListenerRemoval = createRule<RuleOptions, MessageIds>({
  name: 'no-inline-listener-removal',
  meta: {
    interop: {
      runtimes: ['eslint', 'oxlint'],
    },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-inline-listener-removal.md',
      description:
        'Disallow passing a freshly created function to removeEventListener',
    },
    messages: {
      inlineListenerRemoval: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Inline listener removal',
        description:
          'removeEventListener gets a function created on this line, which was never added, so nothing is removed',
        severity: 'HIGH',
        fix: 'Keep the listener in a variable, pass that same reference to addEventListener and removeEventListener',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-inline-listener-removal.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        const listener = node.arguments[1];
        if (
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          propertyName(callee) !== 'removeEventListener' ||
          !listener ||
          !isFresh(listener)
        )
          return;
        context.report({ node: listener, messageId: 'inlineListenerRemoval' });
      },
    };
  },
});
