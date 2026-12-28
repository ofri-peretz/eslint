/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-node-modules-path-import
 * A module specifier with a `node_modules` directory in it reaches into the
 * installed layout of a dependency instead of its public entry point. The
 * layout is not part of the package's contract: a package manager that hoists,
 * nests or links differently (pnpm, Yarn PnP, a monorepo) moves the file and
 * the import breaks. The rule reports `import`, `export ... from`, dynamic
 * `import()`, `require()` and `require.resolve()` with a path that has a
 * `node_modules` segment. A segment is a whole directory name, so
 * `my_node_modules_backup/x` is not reported.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'internalPath';
type RuleOptions = [];

/** The text of a string literal or an interpolation-free template literal. */
function staticText(
  node: TSESTree.Node | null | undefined,
): string | undefined {
  if (!node) return undefined;
  if (node.type === AST_NODE_TYPES.Literal)
    return typeof node.value === 'string' ? node.value : undefined;
  if (
    node.type === AST_NODE_TYPES.TemplateLiteral &&
    node.expressions.length === 0
  )
    return String(node.quasis[0].value.cooked);
  return undefined;
}

/** Does a path of `/` or `\` separated directories name `node_modules`? */
function hasNodeModulesSegment(path: string): boolean {
  return path.split(/[\\/]/).includes('node_modules');
}

export const noNodeModulesPathImport = createRule<RuleOptions, MessageIds>({
  name: 'no-node-modules-path-import',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-node-modules-path-import.md',
      description:
        'Disallow module specifiers that reach into a `node_modules` directory',
    },
    messages: {
      internalPath: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Dependency internals',
        description:
          '"{{path}}" reaches into node_modules, whose layout is not part of any package\'s contract',
        severity: 'MEDIUM',
        fix: 'Import the package by name, or from a subpath its "exports" field publishes',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-node-modules-path-import.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const check = (node: TSESTree.Node | null | undefined): void => {
      const path = staticText(node);
      if (node && path !== undefined && hasNodeModulesSegment(path))
        context.report({ node, messageId: 'internalPath', data: { path } });
    };

    /** `require` / `require.resolve` that is the CommonJS one, not a local. */
    const isRequireCallee = (callee: TSESTree.Node): boolean => {
      const target =
        callee.type === AST_NODE_TYPES.MemberExpression &&
        propertyName(callee) === 'resolve'
          ? callee.object
          : callee;
      if (
        target.type !== AST_NODE_TYPES.Identifier ||
        target.name !== 'require'
      )
        return false;
      let scope: TSESLint.Scope.Scope | null =
        context.sourceCode.getScope(target);
      while (scope) {
        const variable = scope.set.get('require');
        // A `require` the file declares is its own function, not the loader.
        if (variable && variable.defs.length > 0) return false;
        scope = scope.upper;
      }
      return true;
    };

    return {
      ImportDeclaration: (node: TSESTree.ImportDeclaration) =>
        check(node.source),
      ExportAllDeclaration: (node: TSESTree.ExportAllDeclaration) =>
        check(node.source),
      ExportNamedDeclaration: (node: TSESTree.ExportNamedDeclaration) =>
        check(node.source),
      ImportExpression: (node: TSESTree.ImportExpression) => check(node.source),
      TSExternalModuleReference: (node: TSESTree.TSExternalModuleReference) =>
        check(node.expression),
      CallExpression: (node: TSESTree.CallExpression) => {
        if (isRequireCallee(node.callee)) check(node.arguments[0]);
      },
    };
  },
});
