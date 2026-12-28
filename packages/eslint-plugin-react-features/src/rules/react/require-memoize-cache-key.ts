/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: require-memoize-cache-key
 *
 * lodash / underscore `memoize` keys its cache on the FIRST argument only. A
 * function of two or more parameters needs a resolver, or later calls get
 * another call's result.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import { lodashExport, resolveFunction } from '../../utils/render-scope';

type MessageIds = 'missingCacheKey';

/** `undefined`, `null`, `void 0` or nothing: no resolver. */
function isAbsent(node: TSESTree.Node | undefined): boolean {
  if (!node) return true;
  if (node.type === AST_NODE_TYPES.Identifier) return node.name === 'undefined';
  if (node.type === AST_NODE_TYPES.Literal) return node.raw === 'null';
  return (
    node.type === AST_NODE_TYPES.UnaryExpression && node.operator === 'void'
  );
}

export const requireMemoizeCacheKey = createRule<[], MessageIds>({
  name: 'require-memoize-cache-key',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-react-features/docs/rules/require-memoize-cache-key.md',
      description:
        'Require a cache key resolver when memoizing a multi-parameter function',
    },
    schema: [],
    messages: {
      missingCacheKey: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Memoize Ignores Arguments',
        description: 'Only the first argument is the cache key',
        severity: 'HIGH',
        fix: 'Pass a resolver as the second argument: memoize(fn, (a, b) => JSON.stringify([a, b]))',
        documentationLink: 'https://lodash.com/docs/#memoize',
      }),
    },
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const sourceCode = context.sourceCode;
        if (lodashExport(node.callee, sourceCode) !== 'memoize') return;
        const [first, resolver] = node.arguments;
        if (!first || !isAbsent(resolver)) return;
        const fn = resolveFunction(first, sourceCode);
        if (!fn) return;
        const params = fn.params.filter(
          (p) => !(p.type === AST_NODE_TYPES.Identifier && p.name === 'this'),
        );
        if (
          params.length < 2 &&
          !params.some((p) => p.type === AST_NODE_TYPES.RestElement)
        )
          return;
        context.report({
          node:
            node.callee.type === AST_NODE_TYPES.MemberExpression
              ? node.callee.property
              : node.callee,
          messageId: 'missingCacheKey',
        });
      },
    };
  },
});
