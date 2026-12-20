/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-intermediate-array-in-for-of
 * `for (const x of xs.map(f))` builds a whole array only to walk it once.
 * Filter or transform inside the loop body instead, or iterate lazily.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'intermediateArray';
type RuleOptions = [];

const METHODS = new Set(['map', 'filter']);
// Iterator helpers are lazy: `it.values().map(f)` builds nothing.
const LAZY_SOURCES = new Set(['values', 'keys', 'entries', 'iterator']);

const unwrap = (node: TSESTree.Node): TSESTree.Node => {
  let n = node;
  while (
    n.type === AST_NODE_TYPES.TSAsExpression ||
    n.type === AST_NODE_TYPES.TSNonNullExpression ||
    n.type === AST_NODE_TYPES.TSSatisfiesExpression ||
    n.type === AST_NODE_TYPES.ChainExpression
  )
    n = n.expression;
  return n;
};

export const noIntermediateArrayInForOf = createRule<RuleOptions, MessageIds>({
  name: 'no-intermediate-array-in-for-of',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-intermediate-array-in-for-of.md',
      description:
        'Disallow .map() and .filter() directly in a for...of header, which allocates an array just to loop over it',
    },
    messages: {
      intermediateArray: formatLLMMessage({
        icon: MessageIcons.PERFORMANCE,
        issueName: 'Intermediate array in loop header',
        description:
          '.{{method}}() in a {{loop}} header builds a full array before the loop starts',
        severity: 'LOW',
        fix: 'Loop over the source and apply the callback (or a continue guard) inside the body',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-intermediate-array-in-for-of.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      ForOfStatement(node: TSESTree.ForOfStatement) {
        const right = unwrap(node.right);
        if (
          right.type !== AST_NODE_TYPES.CallExpression ||
          right.optional ||
          right.arguments.length === 0 ||
          right.callee.type !== AST_NODE_TYPES.MemberExpression ||
          right.callee.optional ||
          !METHODS.has(propertyName(right.callee) ?? '')
        )
          return;
        const source = unwrap(right.callee.object);
        if (
          source.type === AST_NODE_TYPES.CallExpression &&
          source.callee.type === AST_NODE_TYPES.MemberExpression &&
          LAZY_SOURCES.has(propertyName(source.callee) ?? '') &&
          // `Object.values(o)` / `Object.entries(o)` do build arrays.
          !(
            source.callee.object.type === AST_NODE_TYPES.Identifier &&
            source.callee.object.name === 'Object'
          )
        )
          return;
        context.report({
          node: right.callee.property,
          messageId: 'intermediateArray',
          data: {
            method: propertyName(right.callee),
            loop: node.await ? 'for await…of' : 'for…of',
          },
        });
      },
    };
  },
});
