/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: exports-last
 * Ensure all exports appear after other statements
 *
 * @see https://github.com/import-js/eslint-plugin-import/blob/main/docs/rules/exports-last.md
 */
import type { TSESTree, TSESLint } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'exportNotLast';

type RuleOptions = [];

export const exportsLast = createRule<RuleOptions, MessageIds>({
  name: 'exports-last',
  meta: {
    interop: {
      runtimes: ['eslint', 'oxlint'],
      nativeEquivalent: 'import/exports-last',
    },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-import-next/docs/rules/exports-last.md',
      description: 'Ensure all exports appear after other statements',
      cwe: 'CWE-1078',
      cvss: 2.5,
    },
    messages: {
      exportNotLast: formatLLMMessage({
        icon: MessageIcons.ARCHITECTURE,
        issueName: 'Export Not Last',
        cwe: 'CWE-1078',
        description: 'Export statements should appear at the end of the file',
        severity: 'LOW',
        fix: 'Move this export to the end of the file',
        documentationLink:
          'https://github.com/import-js/eslint-plugin-import/blob/main/docs/rules/exports-last.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      'Program:exit'(node: TSESTree.Program) {
        const body = node.body;
        let lastNonExportIndex = -1;

        // Find all export statements and non-export statements
        const exportIndices: number[] = [];
        const nonExportIndices: number[] = [];

        body.forEach((statement: TSESTree.ProgramStatement, index: number) => {
          const isExport =
            statement.type === AST_NODE_TYPES.ExportDefaultDeclaration ||
            statement.type === AST_NODE_TYPES.ExportNamedDeclaration ||
            statement.type === AST_NODE_TYPES.ExportAllDeclaration;

          if (isExport) {
            // Skip export declarations that are also declarations (export const x = 1)
            // These often need to appear where they're declared
            if (
              statement.type === AST_NODE_TYPES.ExportNamedDeclaration &&
              statement.declaration
            ) {
              // An inline export is exempt from being reported, but it is still an export:
              // it must not count toward lastNonExportIndex either. Pushing it into
              // nonExportIndices made it a positional wall, so a file whose every statement
              // is an export reported the ones before it — telling `export default f` on the
              // second-to-last line to "move to the end of the file" with nothing non-export
              // after it. Upstream eslint-plugin-import (this rule's documentationLink)
              // classifies a declaration-export as an export unconditionally.
              // burgee packages/flagstaff/src/ora.ts:691.
            } else {
              exportIndices.push(index);
            }
          } else {
            nonExportIndices.push(index);
          }
        });

        // Not `Math.max(...nonExportIndices)`: a spread past the engine's
        // argument limit (one entry per statement) throws a RangeError.
        for (const index of nonExportIndices) {
          lastNonExportIndex = Math.max(lastNonExportIndex, index);
        }

        // Check if any export appears before the last non-export
        for (const exportIndex of exportIndices) {
          if (exportIndex < lastNonExportIndex) {
            context.report({
              node: body[exportIndex],
              messageId: 'exportNotLast',
            });
          }
        }
      },
    };
  },
});
