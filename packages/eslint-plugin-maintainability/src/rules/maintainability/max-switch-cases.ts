/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: max-switch-cases
 * A switch with more non-empty case clauses than the limit (default 30).
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'tooManyCases';
type RuleOptions = [{ max?: number }?];

export const maxSwitchCases = createRule<RuleOptions, MessageIds>({
  name: 'max-switch-cases',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/max-switch-cases.md',
      description: 'Limit the number of non-empty case clauses in a switch',
    },
    messages: {
      tooManyCases: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'switch with too many cases',
        description:
          'This switch has more non-empty case clauses than the limit',
        severity: 'LOW',
        fix: 'Replace the switch with a lookup table, or split it by case group',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/max-switch-cases.md',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: { max: { type: 'integer', minimum: 0 } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ max: 30 }],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      SwitchStatement(node: TSESTree.SwitchStatement) {
        const max = context.options[0]?.max ?? 30;
        // A case that falls through from an empty clause counts once, with its body.
        const count = node.cases.filter(
          (c) => c.test !== null && c.consequent.length > 0,
        ).length;
        if (count > max) context.report({ node, messageId: 'tooManyCases' });
      },
    };
  },
});
