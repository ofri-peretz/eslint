/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: unused-import
 * An import binding nothing reads, as a value, a type, a JSX name or a JSDoc
 * `{@link}`. `React` and a `@jsx` pragma factory are exempt.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  MessageIcons,
  createRule,
  formatLLMMessage,
} from '@interlace/eslint-devkit';

type MessageIds = 'unusedImport';
type RuleOptions = [];

export const unusedImport = createRule<RuleOptions, MessageIds>({
  name: 'unused-import',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/unused-import.md',
      description: 'Disallow imports that are never used',
    },
    messages: {
      unusedImport: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unused import',
        description: '`{{name}}` is imported and never used',
        severity: 'LOW',
        fix: 'Remove the import',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/unused-import.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let jsxNames = new Set<string>();
    return {
      before() {
        jsxNames = new Set();
      },
      JSXIdentifier(node: TSESTree.JSXIdentifier) {
        jsxNames.add(node.name);
      },
      'Program:exit'(program: TSESTree.Program) {
        const comments = context.sourceCode.getAllComments();
        const pragma = new Set(
          comments.map(
            (comment) => /@jsx(?:Frag)?\s+(\w+)/.exec(comment.value)?.[1],
          ),
        );
        const jsdoc = comments
          .filter((comment) => comment.value.startsWith('*'))
          .map((comment) => comment.value)
          .join('\n');
        for (const statement of program.body) {
          if (statement.type !== AST_NODE_TYPES.ImportDeclaration) continue;
          for (const variable of context.sourceCode.getDeclaredVariables(
            statement,
          )) {
            const { name } = variable;
            if (
              variable.references.length > 0 ||
              (variable as { eslintUsed?: boolean }).eslintUsed ||
              name === 'React' ||
              jsxNames.has(name) ||
              pragma.has(name) ||
              // `{@link Name}`, `{Name}` in a JSDoc type, `@see Name`.
              new RegExp(
                `(?:\\{(?:@link\\w*\\s+)?|@see\\s+)[^}\\n]*(?<![\\w$])${name.replaceAll('$', '\\$')}(?![\\w$])`,
              ).test(jsdoc)
            )
              continue;
            context.report({
              node: variable.identifiers[0],
              messageId: 'unusedImport',
              data: { name },
            });
          }
        }
      },
    };
  },
});
