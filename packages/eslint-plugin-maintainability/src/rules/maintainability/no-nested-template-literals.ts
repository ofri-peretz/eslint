/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-nested-template-literals
 * A template literal with substitutions inside the substitution of another one.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'nestedTemplate';
type RuleOptions = [];

export const noNestedTemplateLiterals = createRule<RuleOptions, MessageIds>({
  name: 'no-nested-template-literals',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-nested-template-literals.md',
      description:
        'Disallow template literals nested in a template substitution',
    },
    messages: {
      nestedTemplate: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'nested template literal',
        description:
          'This template literal is inside the substitution of another template literal',
        severity: 'LOW',
        fix: 'Extract the inner template into a named variable',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-nested-template-literals.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const outers: TSESTree.TemplateLiteral[] = [];
    return {
      TemplateLiteral(node: TSESTree.TemplateLiteral) {
        const outer = outers.at(-1);
        // A nested literal without substitutions is just a string; one that starts
        // on a different line than its outer literal ends on is laid out on purpose.
        if (
          outer &&
          node.expressions.length > 0 &&
          node.loc.start.line === outer.loc.end.line
        )
          context.report({ node, messageId: 'nestedTemplate' });
        outers.push(node);
      },
      'TemplateLiteral:exit'() {
        outers.pop();
      },
    };
  },
});
