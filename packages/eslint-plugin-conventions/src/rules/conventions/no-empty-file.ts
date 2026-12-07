/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-empty-file
 * A source file with no code: nothing but whitespace, comments, directives
 * such as `'use strict'`, or empty statements. Usually generated output or a
 * file whose last export was moved away and the file left behind.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'emptyFile';
type RuleOptions = [];

const isNoCode = (statement: TSESTree.ProgramStatement) =>
  statement.type === AST_NODE_TYPES.EmptyStatement ||
  (statement.type === AST_NODE_TYPES.ExpressionStatement &&
    'directive' in statement &&
    typeof statement.directive === 'string');

export const noEmptyFile = createRule<RuleOptions, MessageIds>({
  name: 'no-empty-file',
  meta: {
    interop: {
      runtimes: ['eslint', 'oxlint'],
    },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-empty-file.md',
      description: 'Disallow source files that contain no code',
    },
    messages: {
      emptyFile: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Empty file',
        description:
          'This file has no code: only whitespace, comments or directives',
        severity: 'LOW',
        fix: 'Delete the file, or add the code it was meant to hold',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-empty-file.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      Program(node: TSESTree.Program) {
        if (node.body.every(isNoCode))
          context.report({
            loc: { line: 1, column: 0 },
            messageId: 'emptyFile',
          });
      },
    };
  },
});
