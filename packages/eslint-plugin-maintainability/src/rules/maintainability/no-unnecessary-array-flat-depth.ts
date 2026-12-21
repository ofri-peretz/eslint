/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unnecessary-array-flat-depth
 * `flat(1)` repeats the default depth of `Array#flat()`, which is 1.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'unnecessaryFlatDepth';
type RuleOptions = [];

/** The method name of a plain `receiver.name(…)` call, or `undefined`. */
function methodName(node: TSESTree.CallExpression): string | undefined {
  const { callee } = node;
  if (
    node.optional ||
    callee.type !== AST_NODE_TYPES.MemberExpression ||
    callee.computed ||
    callee.optional ||
    callee.property.type !== AST_NODE_TYPES.Identifier
  )
    return undefined;
  return callee.property.name;
}

export const noUnnecessaryArrayFlatDepth = createRule<RuleOptions, MessageIds>({
  name: 'no-unnecessary-array-flat-depth',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-array-flat-depth.md',
      description: 'Disallow passing 1 as the depth argument of flat()',
    },
    messages: {
      unnecessaryFlatDepth: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unnecessary flat depth',
        description:
          'Passing `1` as the `depth` argument is unnecessary: flat() already flattens one level',
        severity: 'LOW',
        fix: 'Remove the argument: write `.flat()`',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-array-flat-depth.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        if (methodName(node) !== 'flat' || node.arguments.length !== 1) return;
        const [depth] = node.arguments;
        if (depth.type === AST_NODE_TYPES.Literal && depth.value === 1)
          context.report({ node: depth, messageId: 'unnecessaryFlatDepth' });
      },
    };
  },
});
