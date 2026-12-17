/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-nested-switch
 * A switch inside another switch, at any depth, even through a function.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'nestedSwitch';
type RuleOptions = [];

export const noNestedSwitch = createRule<RuleOptions, MessageIds>({
  name: 'no-nested-switch',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-nested-switch.md',
      description: 'Disallow a switch nested in another switch',
    },
    messages: {
      nestedSwitch: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'nested switch',
        description:
          'This switch sits inside another switch, which hides which case a branch belongs to',
        severity: 'MEDIUM',
        fix: 'Move the inner switch into its own function, or flatten the cases',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-nested-switch.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let depth = 0;
    return {
      SwitchStatement(node: TSESTree.SwitchStatement) {
        if (depth > 0) context.report({ node, messageId: 'nestedSwitch' });
        depth++;
      },
      'SwitchStatement:exit'() {
        depth--;
      },
    };
  },
});
