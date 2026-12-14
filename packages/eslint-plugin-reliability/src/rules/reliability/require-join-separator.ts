/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: require-join-separator
 * `arr.join()` with no argument joins with a comma, not with nothing. Code that
 * meant to concatenate (`chars.join()`) silently produces `"a,b,c"`. Reported:
 * `x.join()` with no arguments, and `Array.prototype.join.call(x)` /
 * `[].join.call(x)` with no separator. A receiver the source proves is not an
 * array (`{}`, a literal, `new Set()`) is skipped. The fix writes the default
 * out, `.join(',')`.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';
import { knownNotArray } from '../../lib/array-receiver';

type MessageIds = 'missingSeparator';
type RuleOptions = [];

export const requireJoinSeparator = createRule<RuleOptions, MessageIds>({
  name: 'require-join-separator',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/require-join-separator.md',
      description:
        'Require the separator argument of `Array#join()`, so the default comma is a visible choice',
    },
    messages: {
      missingSeparator: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'join() without separator',
        description:
          '`.join()` with no argument joins with a comma, not with an empty string',
        severity: 'LOW',
        fix: "Pass the separator: `.join(',')` to keep the comma, `.join('')` to concatenate",
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/require-join-separator.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** `Array.prototype.join` or `[].join`. */
    function isArrayJoin(n: TSESTree.Node): boolean {
      if (
        n.type !== AST_NODE_TYPES.MemberExpression ||
        propertyName(n) !== 'join'
      )
        return false;
      const o = n.object;
      if (o.type === AST_NODE_TYPES.ArrayExpression)
        return o.elements.length === 0;
      return (
        o.type === AST_NODE_TYPES.MemberExpression &&
        propertyName(o) === 'prototype' &&
        o.object.type === AST_NODE_TYPES.Identifier &&
        o.object.name === 'Array'
      );
    }

    function report(node: TSESTree.CallExpression, at: TSESTree.Node): void {
      const closing = context.sourceCode.getLastToken(node)!;
      const text = node.arguments.length > 0 ? ", ','" : "','";
      context.report({
        node: at,
        messageId: 'missingSeparator',
        fix: (fixer) => fixer.insertTextBefore(closing, text),
      });
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (node.optional || callee.type !== AST_NODE_TYPES.MemberExpression)
          return;
        const method = propertyName(callee);
        if (
          method === 'join' &&
          node.arguments.length === 0 &&
          !knownNotArray(callee.object, context.sourceCode)
        )
          return report(node, callee.property);
        if (
          method === 'call' &&
          node.arguments.length === 1 &&
          node.arguments[0]!.type !== AST_NODE_TYPES.SpreadElement &&
          isArrayJoin(callee.object)
        )
          report(node, callee);
      },
    };
  },
});
