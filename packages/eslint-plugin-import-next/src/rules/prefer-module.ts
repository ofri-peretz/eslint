/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: prefer-module
 *
 * Disallows what only works outside an ES module: a `"use strict"` directive,
 * a `return` outside a function, and the CommonJS globals `require`, `module`,
 * `exports`, `__filename` and `__dirname`.
 *
 * `.cjs` and `.cts` files are CommonJS on purpose and are skipped. A global is
 * only reported when the config declares it and the file does not bind the
 * name itself.
 */
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';

type MessageIds =
  | 'useStrict'
  | 'globalReturn'
  | 'commonjsGlobal'
  | 'removeUseStrict'
  | 'useImportMeta';

const COMMONJS_GLOBALS = [
  'require',
  'module',
  'exports',
  '__filename',
  '__dirname',
];

const TYPE_POSITION =
  /^TS(QualifiedName|TypeReference|TypeQuery|ClassImplements|InterfaceHeritage)$/;

const IMPORT_META: Record<string, string> = {
  __filename: 'import.meta.filename',
  __dirname: 'import.meta.dirname',
};

function isInsideFunction(node: TSESTree.Node): boolean {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (/Function(Declaration|Expression)$/.test(parent.type)) return true;
  }
  return false;
}

export const preferModule = createRule<[], MessageIds>({
  name: 'prefer-module',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    hasSuggestions: true,
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-import-next/docs/rules/prefer-module.md',
      description:
        'Disallow CommonJS-only syntax and globals in files that should be ES modules',
    },
    messages: {
      useStrict: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: '"use strict" directive',
        description:
          'ES modules are always strict; the directive does nothing.',
        severity: 'LOW',
        fix: 'Remove the directive',
        documentationLink:
          'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Strict_mode',
      }),
      globalReturn: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'return outside a function',
        description: 'A top-level `return` is a syntax error in an ES module.',
        severity: 'MEDIUM',
        fix: 'Move the code into a function',
        documentationLink: 'https://nodejs.org/api/esm.html',
      }),
      commonjsGlobal: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'CommonJS global',
        description: '`{{name}}` does not exist in an ES module.',
        severity: 'MEDIUM',
        fix: 'Use import, export or import.meta',
        documentationLink:
          'https://nodejs.org/api/esm.html#differences-between-es-modules-and-commonjs',
      }),
      removeUseStrict: 'Remove the "use strict" directive',
      useImportMeta: 'Replace with `{{replacement}}`',
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    function reportGlobals(program: TSESTree.Program) {
      // For `Program`, `getScope` returns the global scope.
      const scope = context.sourceCode.getScope(program);
      for (const name of COMMONJS_GLOBALS) {
        const variable = scope.set.get(name);
        // Undeclared, or declared by the file itself: not the CommonJS global.
        if (!variable || variable.defs.length > 0) continue;
        for (const reference of variable.references) {
          const node = reference.identifier as TSESTree.Identifier;
          // `let a: module.Foo` names a type, which nothing reads at run time.
          if (TYPE_POSITION.test(node.parent.type)) continue;
          const replacement = IMPORT_META[name];
          context.report({
            node,
            messageId: 'commonjsGlobal',
            data: { name },
            suggest: replacement
              ? [
                  {
                    messageId: 'useImportMeta',
                    data: { replacement },
                    fix: (fixer) =>
                      fixer.replaceText(
                        node,
                        // `{ __dirname }` has to keep its key.
                        node.parent.type === 'Property' && node.parent.shorthand
                          ? `${name}: ${replacement}`
                          : replacement,
                      ),
                  },
                ]
              : [],
          });
        }
      }
    }

    return {
      Program(node: TSESTree.Program) {
        if (/\.c[jt]s$/i.test(context.filename)) return;
        reportGlobals(node);
      },
      ExpressionStatement(node: TSESTree.ExpressionStatement) {
        if (node.directive !== 'use strict') return;
        if (/\.c[jt]s$/i.test(context.filename)) return;
        context.report({
          node,
          messageId: 'useStrict',
          suggest: [
            {
              messageId: 'removeUseStrict',
              fix: (fixer) => fixer.remove(node),
            },
          ],
        });
      },
      ReturnStatement(node: TSESTree.ReturnStatement) {
        if (isInsideFunction(node)) return;
        if (/\.c[jt]s$/i.test(context.filename)) return;
        context.report({ node, messageId: 'globalReturn' });
      },
    };
  },
});
