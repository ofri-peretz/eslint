/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: prefer-merged-if
 * An `if` with no `else` whose only statement is another `if` with no
 * `else`: `if (a) { if (b) { go(); } }` is `if (a && b) { go(); }`, one
 * level of nesting fewer.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'mergeIf';
type RuleOptions = [];

/** The lone else-less `if` that is all of `statement`, or null. */
const loneIf = (statement: TSESTree.Statement) => {
  const inner =
    statement.type === AST_NODE_TYPES.BlockStatement &&
    statement.body.length === 1
      ? statement.body[0]
      : statement;
  return inner?.type === AST_NODE_TYPES.IfStatement && !inner.alternate
    ? inner
    : null;
};

export const preferMergedIf = createRule<RuleOptions, MessageIds>({
  name: 'prefer-merged-if',
  meta: {
    interop: {
      runtimes: ['eslint', 'oxlint'],
    },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/prefer-merged-if.md',
      description:
        'Prefer one if with && over an if whose only statement is another if, neither with an else',
    },
    messages: {
      mergeIf: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Mergeable if',
        description:
          'This if is the only statement of an outer if, and neither has an else',
        severity: 'LOW',
        fix: 'Merge the conditions: if (outer && inner) { ... }',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/prefer-merged-if.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      IfStatement(node: TSESTree.IfStatement) {
        if (node.alternate) return;
        const inner = loneIf(node.consequent);
        if (inner) context.report({ node: inner, messageId: 'mergeIf' });
      },
    };
  },
});
