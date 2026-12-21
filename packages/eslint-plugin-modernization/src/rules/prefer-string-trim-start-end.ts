/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'preferTrimStartEnd';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-string-trim-start-end.md';
const RENAMES: Record<string, string> = {
  trimLeft: 'trimStart',
  trimRight: 'trimEnd',
};

export const preferStringTrimStartEnd = createRule<RuleOptions, MessageIds>({
  name: 'prefer-string-trim-start-end',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Prefer `trimStart()` and `trimEnd()` over the legacy `trimLeft()` and `trimRight()`',
    },
    messages: {
      preferTrimStartEnd: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'legacy trimLeft/trimRight alias',
        description:
          '`trimLeft` and `trimRight` are non-standard aliases kept for web compatibility; `trimStart` and `trimEnd` are the standard names',
        severity: 'LOW',
        fix: 'Rename the call to `trimStart()` or `trimEnd()`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          node.arguments.length > 0
        )
          return;
        const method = propertyName(callee);
        if (method === null || !Object.hasOwn(RENAMES, method)) return;
        const property = callee.property;
        context.report({
          node: property,
          messageId: 'preferTrimStartEnd',
          fix: callee.computed
            ? null
            : (fixer) => fixer.replaceText(property, RENAMES[method]!),
        });
      },
    };
  },
});
