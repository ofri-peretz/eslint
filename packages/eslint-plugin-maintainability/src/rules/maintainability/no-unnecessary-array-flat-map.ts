/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unnecessary-array-flat-map
 * `flatMap(x => [expr])`: each callback returns exactly one item, so the flat
 * step does nothing and `map(x => expr)` says it directly.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'unnecessaryFlatMap';
type RuleOptions = [];

/** The method name and member node of a plain `receiver.name(…)` call. */
function methodOf(
  node: TSESTree.CallExpression,
): { name: string; property: TSESTree.Identifier } | undefined {
  const { callee } = node;
  if (
    node.optional ||
    callee.type !== AST_NODE_TYPES.MemberExpression ||
    callee.computed ||
    callee.optional ||
    callee.property.type !== AST_NODE_TYPES.Identifier
  )
    return undefined;
  return { name: callee.property.name, property: callee.property };
}

export const noUnnecessaryArrayFlatMap = createRule<RuleOptions, MessageIds>({
  name: 'no-unnecessary-array-flat-map',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-array-flat-map.md',
      description:
        'Disallow flatMap() whose callback always returns a single-item array literal',
    },
    messages: {
      unnecessaryFlatMap: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unnecessary flatMap',
        description:
          'Prefer .map() over .flatMap() when the callback returns a one-item array literal',
        severity: 'LOW',
        fix: 'Replace flatMap with map and return the item itself',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-array-flat-map.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const method = methodOf(node);
        if (method?.name !== 'flatMap' || node.arguments.length !== 1) return;
        const [callback] = node.arguments;
        if (
          callback.type !== AST_NODE_TYPES.ArrowFunctionExpression ||
          callback.async ||
          callback.params.length !== 1 ||
          callback.params[0].type !== AST_NODE_TYPES.Identifier ||
          callback.body.type !== AST_NODE_TYPES.ArrayExpression
        )
          return;
        const [item] = callback.body.elements;
        if (
          callback.body.elements.length !== 1 ||
          !item ||
          item.type === AST_NODE_TYPES.SpreadElement
        )
          return;
        context.report({
          node: method.property,
          messageId: 'unnecessaryFlatMap',
        });
      },
    };
  },
});
