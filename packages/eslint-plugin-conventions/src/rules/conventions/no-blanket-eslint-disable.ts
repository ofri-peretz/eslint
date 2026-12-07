/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-blanket-eslint-disable
 * `/* eslint-disable *\/` or `// eslint-disable-next-line` with no rule list
 * silences every rule, including the ones nobody meant to silence. It is the
 * usual shortcut an agent takes to make a lint run pass.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'blanketDisable';
type RuleOptions = [];

const DIRECTIVE = /^\s*(eslint-disable(?:-next-line|-line)?)(?=\s|$)(.*)$/s;

/** The directive name when `comment` disables every rule, else null. */
export const blanketDirective = (comment: TSESTree.Comment) => {
  const match = DIRECTIVE.exec(comment.value);
  if (!match) return null;
  // Text after `--` is a description, not a rule list.
  const rules = match[2].split(/\s--\s|\s--$/)[0].trim();
  return rules ? null : match[1];
};

export const noBlanketEslintDisable = createRule<RuleOptions, MessageIds>({
  name: 'no-blanket-eslint-disable',
  meta: {
    interop: {
      // ESLint only: the report sits at column -1 so the blanket directive it
      // names cannot suppress it, and oxlint rejects an out-of-range column.
      runtimes: ['eslint'],
    },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-blanket-eslint-disable.md',
      description: 'Disallow eslint-disable comments that name no rule',
    },
    messages: {
      blanketDisable: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Blanket {{directive}}',
        description:
          '{{directive}} without a rule list turns off every rule, not just the one that fired',
        severity: 'MEDIUM',
        fix: 'Name the rules: {{directive}} rule-a, rule-b -- why',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-blanket-eslint-disable.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          const directive = blanketDirective(comment);
          if (directive)
            context.report({
              // Column -1 puts the report before the directive it names, which
              // would otherwise suppress it: a blanket disable silences this rule too.
              loc: {
                start: { ...comment.loc.start, column: -1 },
                end: comment.loc.end,
              },
              messageId: 'blanketDisable',
              data: { directive },
            });
        }
      },
    };
  },
});
