/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: max-lines
 * A file with too many lines of code. Blank lines and comment-only lines do
 * not count.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import { codeLineCount } from '../../utils/code-lines';

type MessageIds = 'maxLines';
type RuleOptions = [{ maximum?: number }?];

const DEFAULT_MAXIMUM = 1000;

export const maxLines = createRule<RuleOptions, MessageIds>({
  name: 'max-lines',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/max-lines.md',
      description: 'Enforce a maximum number of lines of code per file',
    },
    messages: {
      maxLines: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'File too long',
        description:
          'This file has {{count}} lines of code, more than the {{maximum}} allowed',
        severity: 'LOW',
        fix: 'Split the file into modules with one responsibility each',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/max-lines.md',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: { maximum: { type: 'integer', minimum: 0 } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let maximum: number;
    return {
      before() {
        maximum = context.options[0]?.maximum ?? DEFAULT_MAXIMUM;
      },
      'Program:exit'(program: TSESTree.Program) {
        const count = codeLineCount(context.sourceCode, {
          start: { line: 1, column: 0 },
          end: { line: context.sourceCode.lines.length, column: 0 },
        });
        if (count <= maximum) return;
        context.report({
          node: program,
          loc: { line: 1, column: 0 },
          messageId: 'maxLines',
          data: { count, maximum },
        });
      },
    };
  },
});
