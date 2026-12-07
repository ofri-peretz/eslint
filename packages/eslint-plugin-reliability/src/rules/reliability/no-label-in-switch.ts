/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-label-in-switch
 * A label directly inside a switch case: `case 1: foo(); bar: baz();`. It
 * parses, but `bar:` is a statement label, not a `case bar:`. Almost always
 * a `case` keyword was dropped, so that value now runs the previous case.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'labelInSwitch';
type RuleOptions = [];

export const noLabelInSwitch = createRule<RuleOptions, MessageIds>({
  name: 'no-label-in-switch',
  meta: {
    interop: {
      runtimes: ['eslint', 'oxlint'],
    },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-label-in-switch.md',
      description:
        'Disallow labels directly inside a switch case, usually a missing case keyword',
    },
    messages: {
      labelInSwitch: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Label in switch',
        description:
          '`{{label}}:` is a statement label, not a case; the value {{label}} is never matched',
        severity: 'HIGH',
        fix: 'Write `case {{label}}:` if a case was meant, or move the label out of the switch',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-label-in-switch.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      LabeledStatement(node: TSESTree.LabeledStatement) {
        if (node.parent.type !== AST_NODE_TYPES.SwitchCase) return;
        context.report({
          node: node.label,
          messageId: 'labelInSwitch',
          data: { label: node.label.name },
        });
      },
    };
  },
});
