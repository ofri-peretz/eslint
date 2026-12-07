/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-combined-case-values
 * `case 1, 2:` and `case 'a' || 'b':` read as "either value", but a `case`
 * takes one expression. The comma form evaluates to its last operand and the
 * `||` form to its first truthy one, so only one value ever matches.
 *
 * Reported: a `case` test that is a comma (sequence) expression, or a `||` /
 * `&&` expression, unless the `switch` is `switch (true)` or `switch (false)`,
 * where each `case` is a condition by design.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'commaOrLogicalCase';
type RuleOptions = [];

export const noCombinedCaseValues = createRule<RuleOptions, MessageIds>({
  name: 'no-combined-case-values',
  meta: {
    interop: {
      runtimes: ['eslint', 'oxlint'],
      nativeEquivalent: 'sonarjs/comma-or-logical-or-case',
    },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-combined-case-values.md',
      description:
        'Disallow `case a, b:` and `case a || b:`, which match only one value',
    },
    messages: {
      commaOrLogicalCase: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Comma or logical case',
        description:
          '`case` with `{{op}}` matches a single value, not each operand',
        severity: 'HIGH',
        fix: 'Write one `case` per value and let them fall through: `case a: case b:`',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-combined-case-values.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      SwitchCase(node: TSESTree.SwitchCase) {
        const test = node.test;
        if (!test) return;
        let op: string;
        if (test.type === AST_NODE_TYPES.SequenceExpression) {
          op = ',';
        } else if (
          test.type === AST_NODE_TYPES.LogicalExpression &&
          test.operator !== '??'
        ) {
          const d = (node.parent as TSESTree.SwitchStatement).discriminant;
          // switch (true) idiom: only a boolean Literal, which no template literal spells.
          if (
            d.type === AST_NODE_TYPES.Literal &&
            typeof d.value === 'boolean'
          ) {
            return;
          }
          op = test.operator;
        } else {
          return;
        }
        context.report({
          node: test,
          messageId: 'commaOrLogicalCase',
          data: { op },
        });
      },
    };
  },
});
