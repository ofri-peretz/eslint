/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-duplicate-type-constituent
 * A union or intersection that lists the same member twice (`A | B | A`,
 * `string & string`) says nothing the first occurrence did not: the repeat is
 * a copy-paste leftover or a member meant to be a different type. Members are
 * compared by their tokens, so spacing and comments do not hide a duplicate.
 * Every repeat after the first is reported.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'duplicateConstituent';
type RuleOptions = [];

export const noDuplicateTypeConstituent = createRule<RuleOptions, MessageIds>({
  name: 'no-duplicate-type-constituent',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-duplicate-type-constituent.md',
      description:
        'Disallow listing the same type twice in a union or intersection',
    },
    messages: {
      duplicateConstituent: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Duplicate type constituent',
        description:
          'This member repeats an earlier member of the same {{kind}} type',
        severity: 'MEDIUM',
        fix: 'Remove the duplicate, or replace it with the type that was meant',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-duplicate-type-constituent.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const check = (
      node: TSESTree.TSUnionType | TSESTree.TSIntersectionType,
      kind: string,
    ) => {
      const seen = new Set<string>();
      for (const member of node.types) {
        const key = context.sourceCode
          .getTokens(member)
          .map((t) => t.value)
          .join(' ');
        if (seen.has(key)) {
          context.report({
            node: member,
            messageId: 'duplicateConstituent',
            data: { kind },
          });
        } else seen.add(key);
      }
    };
    return {
      TSUnionType(node: TSESTree.TSUnionType) {
        check(node, 'union');
      },
      TSIntersectionType(node: TSESTree.TSIntersectionType) {
        check(node, 'intersection');
      },
    };
  },
});
