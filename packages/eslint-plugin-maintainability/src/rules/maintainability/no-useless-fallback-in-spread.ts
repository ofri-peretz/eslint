/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-useless-fallback-in-spread
 * `{ ...(a || {}) }` and `{ ...(a ?? {}) }`: spreading `null`, `undefined` or
 * any other primitive into an object literal adds nothing, so the empty
 * object fallback is redundant. Array spread and call spread are different
 * (they throw on `undefined`) and are not touched. Report-only.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'uselessFallback';
type RuleOptions = [];

export const noUselessFallbackInSpread = createRule<RuleOptions, MessageIds>({
  name: 'no-useless-fallback-in-spread',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-fallback-in-spread.md',
      description:
        'Disallow an empty object fallback when spreading into an object literal',
    },
    messages: {
      uselessFallback: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless fallback in spread',
        description:
          'Object spread already ignores null and undefined, so the empty object fallback does nothing',
        severity: 'LOW',
        fix: 'Spread the value directly: replace `{ ...(a || {}) }` with `{ ...a }`',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-fallback-in-spread.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      LogicalExpression(node: TSESTree.LogicalExpression) {
        if (node.operator !== '||' && node.operator !== '??') return;
        const { right, parent } = node;
        if (
          right.type !== AST_NODE_TYPES.ObjectExpression ||
          right.properties.length !== 0
        )
          return;
        if (
          parent.type !== AST_NODE_TYPES.SpreadElement ||
          parent.parent.type !== AST_NODE_TYPES.ObjectExpression
        )
          return;
        context.report({ node: right, messageId: 'uselessFallback' });
      },
    };
  },
});
