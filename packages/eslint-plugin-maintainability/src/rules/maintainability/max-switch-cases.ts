/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: max-switch-cases
 * A `switch` with dozens of non-empty cases is a lookup table written as code.
 * Empty cases that fall through to the next one, and `default`, are not counted.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'tooManyCases';
type RuleOptions = [{ max: number }];

export const maxSwitchCases = createRule<RuleOptions, MessageIds>({
  name: 'max-switch-cases',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/max-switch-cases.md',
      description: 'Limit the number of non-empty cases in a switch statement',
    },
    messages: {
      tooManyCases: formatLLMMessage({
        icon: MessageIcons.COMPLEXITY,
        issueName: 'Too many switch cases',
        description: '{{count}} non-empty cases (max: {{max}})',
        severity: 'MEDIUM',
        fix: 'Replace the switch with a lookup object or Map, or split it by concern',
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
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>, options) {
    return {
      SwitchStatement(node: TSESTree.SwitchStatement) {
        const [{ max }] = options();
        const count = node.cases.filter(
          (c) => c.test !== null && c.consequent.length > 0,
        ).length;
        if (count <= max) return;
        const keyword = context.sourceCode.getFirstToken(node)!;
        context.report({
          loc: keyword.loc,
          messageId: 'tooManyCases',
          data: { count: String(count), max: String(max) },
        });
      },
    };
  },
});
