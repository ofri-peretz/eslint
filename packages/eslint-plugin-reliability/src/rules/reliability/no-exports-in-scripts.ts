/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
/** ESLint Rule: no-exports-in-scripts. A file that starts with a hashbang is run, not imported. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'exportInScript';
type RuleOptions = [];
const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-exports-in-scripts.md';

export const noExportsInScripts = createRule<RuleOptions, MessageIds>({
  name: 'no-exports-in-scripts',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: DOC,
      description: 'Disallow exports in files that start with a hashbang',
    },
    messages: {
      exportInScript: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Export in a script',
        description:
          'This file has a hashbang, so it is run as a program and nothing imports it',
        severity: 'MEDIUM',
        fix: 'Move the exported code to a module and import it from the script',
        documentationLink: DOC,
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const check = (node: TSESTree.Node) => {
      if (context.sourceCode.text.startsWith('#!')) {
        context.report({ node, messageId: 'exportInScript' });
      }
    };
    return {
      ExportNamedDeclaration: check,
      ExportDefaultDeclaration: check,
      ExportAllDeclaration: check,
      TSExportAssignment: check,
    };
  },
});
