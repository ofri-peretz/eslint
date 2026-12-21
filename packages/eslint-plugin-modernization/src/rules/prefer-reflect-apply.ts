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

type MessageIds = 'preferReflectApply' | 'useReflectApply';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-reflect-apply.md';

function isFunctionPrototypeApply(node: TSESTree.Node): boolean {
  if (
    node.type !== AST_NODE_TYPES.MemberExpression ||
    propertyName(node) !== 'apply'
  )
    return false;
  const proto = node.object;
  return (
    proto.type === AST_NODE_TYPES.MemberExpression &&
    propertyName(proto) === 'prototype' &&
    proto.object.type === AST_NODE_TYPES.Identifier &&
    proto.object.name === 'Function'
  );
}

export const preferReflectApply = createRule<RuleOptions, MessageIds>({
  name: 'prefer-reflect-apply',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    hasSuggestions: true,
    docs: {
      url: DOCS,
      description: 'Prefer `Reflect.apply()` over `Function#apply()`',
    },
    messages: {
      preferReflectApply: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Function#apply used for a call',
        description:
          '`fn.apply(thisArg, args)` breaks when `apply` is overridden on the function; `Reflect.apply(fn, thisArg, args)` cannot be shadowed',
        severity: 'LOW',
        fix: 'Call `Reflect.apply(fn, thisArg, args)`',
        documentationLink: DOCS,
      }),
      useReflectApply:
        'Replace with `Reflect.apply()` (check the receiver is a function)',
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional ||
          node.optional ||
          node.arguments.some((a) => a.type === AST_NODE_TYPES.SpreadElement)
        )
          return;
        const method = propertyName(callee);
        const sc = context.sourceCode;
        // Function.prototype.apply.call(fn, thisArg, args)
        if (
          method === 'call' &&
          node.arguments.length === 3 &&
          isFunctionPrototypeApply(callee.object)
        ) {
          context.report({
            node,
            messageId: 'preferReflectApply',
            fix: (fixer) =>
              fixer.replaceText(
                node,
                `Reflect.apply(${node.arguments.map((a) => sc.getText(a)).join(', ')})`,
              ),
          });
          return;
        }
        // fn.apply(thisArg, args)
        if (method !== 'apply' || node.arguments.length !== 2) return;
        if (isFunctionPrototypeApply(callee)) return;
        // A suggestion, not a fix: the name alone does not prove the receiver is a
        // function, and `{ apply(ctx, opts) {} }.apply(a, b)` would be rewritten to
        // call `a`. The `Function.prototype.apply.call` form above is unambiguous.
        context.report({
          node,
          messageId: 'preferReflectApply',
          suggest: [
            {
              messageId: 'useReflectApply',
              fix: (fixer) =>
                fixer.replaceText(
                  node,
                  `Reflect.apply(${sc.getText(callee.object)}, ${sc.getText(node.arguments[0]!)}, ${sc.getText(node.arguments[1]!)})`,
                ),
            },
          ],
        });
      },
    };
  },
});
