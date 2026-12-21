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

type MessageIds = 'preferSlice';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-string-slice.md';

const NON_NEGATIVE_INTEGER = /^(?:0|[1-9]\d*)$/;

function nonNegativeInteger(node: TSESTree.Node | undefined): number | null {
  if (
    node?.type !== AST_NODE_TYPES.Literal ||
    typeof node.value !== 'number' ||
    !NON_NEGATIVE_INTEGER.test(node.raw)
  )
    return null;
  return node.value;
}

export const preferStringSlice = createRule<RuleOptions, MessageIds>({
  name: 'prefer-string-slice',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Prefer `slice()` over the deprecated `substr()` and the inconsistent `substring()`',
    },
    messages: {
      preferSlice: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'substr/substring used instead of slice',
        description:
          '`substr` is deprecated and `substring` swaps and clamps its arguments; `slice` has one predictable rule for start, end and negative indexes',
        severity: 'LOW',
        fix: 'Use `slice(start, end)`; mind that `substr` takes a length, not an end',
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
        if (
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          node.arguments.some((a) => a.type === AST_NODE_TYPES.SpreadElement)
        )
          return;
        const method = propertyName(callee);
        if (method !== 'substr' && method !== 'substring') return;
        const property = callee.property;
        const [first, second] = node.arguments;
        const a = nonNegativeInteger(first);
        const b = nonNegativeInteger(second);
        // Only rewrite when both methods agree on the result
        const safe =
          method === 'substr'
            ? node.arguments.length <= 1 ||
              (a === 0 && b !== null && node.arguments.length === 2)
            : (node.arguments.length === 1 && a !== null) ||
              (node.arguments.length === 2 &&
                a !== null &&
                b !== null &&
                a <= b);
        context.report({
          node: property,
          messageId: 'preferSlice',
          fix:
            safe && !callee.computed
              ? (fixer) => fixer.replaceText(property, 'slice')
              : null,
        });
      },
    };
  },
});
