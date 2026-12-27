/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-small-switch
 * A `switch` with fewer than three clauses (two, when one is `default`) reads
 * better as `if`. An exhaustiveness check in `default` keeps it.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  MessageIcons,
  createRule,
  formatLLMMessage,
} from '@interlace/eslint-devkit';

type MessageIds = 'smallSwitch';
type RuleOptions = [];

export const noSmallSwitch = createRule<RuleOptions, MessageIds>({
  name: 'no-small-switch',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-small-switch.md',
      description: 'Disallow `switch` statements with too few cases',
    },
    messages: {
      smallSwitch: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Small switch',
        description: 'This `switch` has too few cases to be worth it',
        severity: 'LOW',
        fix: 'Use `if` / `else`',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-small-switch.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      SwitchStatement(node: TSESTree.SwitchStatement) {
        const fallback = node.cases.find((item) => item.test === null);
        if (node.cases.length > (fallback ? 2 : 1)) return;
        // `default: const x: never = value;` / `assertNever(value)`.
        const subject = context.sourceCode.getText(node.discriminant);
        const exhaustive = fallback?.consequent.some((statement) => {
          const text = context.sourceCode.getText(statement);
          return (
            (statement.type === AST_NODE_TYPES.VariableDeclaration &&
              text.includes(': never') &&
              statement.declarations.some(
                ({ init }) =>
                  init && context.sourceCode.getText(init) === subject,
              )) ||
            (/never|unreachable|exhaustive/i.test(text) &&
              text.includes(`(${subject}`))
          );
        });
        if (exhaustive) return;
        context.report({
          node: context.sourceCode.getFirstToken(node)!,
          messageId: 'smallSwitch',
        });
      },
    };
  },
});
