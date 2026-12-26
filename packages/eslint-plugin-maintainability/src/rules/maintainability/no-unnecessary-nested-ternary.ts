/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unnecessary-nested-ternary
 * `a ? (b ? X : Y) : Y` is `a && b ? X : Y` and `a ? X : (b ? X : Y)` is
 * `a || b ? X : Y`: a nested ternary that repeats an outer branch says the
 * same thing in two levels. Two branches are "the same" when their tokens are
 * identical, so `Y` and `Y as T` are not merged. Report-only.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'mergeable';
type RuleOptions = [];

const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-nested-ternary.md';

export const noUnnecessaryNestedTernary = createRule<RuleOptions, MessageIds>({
  name: 'no-unnecessary-nested-ternary',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOC,
      description:
        'Disallow a nested ternary that repeats a branch of the outer ternary',
    },
    messages: {
      mergeable: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unnecessary nested ternary',
        description:
          'This nested ternary repeats a branch of the outer ternary, so the two conditions can be combined',
        severity: 'LOW',
        fix: 'Combine the conditions with && or || (negate the inner one if the repeated branch is its consequent) and drop the inner ternary',
        documentationLink: DOC,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const text = (node: TSESTree.Node): string =>
      context.sourceCode
        .getTokens(node)
        .map((token) => token.value)
        .join(' ')
        // `o['k']` and `o.k` read the same property.
        .replace(
          /(\?\. )?\[ (['"])([A-Za-z_$][\w$]*)\2 \]/g,
          (_, optional: string | undefined, _quote, key: string) =>
            `${optional ?? '. '}${key}`,
        );

    /** `inner` is a ternary with one branch that is the outer `shared` branch. */
    const repeats = (
      inner: TSESTree.Expression,
      shared: TSESTree.Expression,
    ): boolean =>
      inner.type === AST_NODE_TYPES.ConditionalExpression &&
      (text(inner.consequent) === text(shared) ||
        text(inner.alternate) === text(shared));

    return {
      ConditionalExpression(node: TSESTree.ConditionalExpression) {
        if (
          !repeats(node.consequent, node.alternate) &&
          !repeats(node.alternate, node.consequent)
        )
          return;
        context.report({ node, messageId: 'mergeable' });
      },
    };
  },
});
