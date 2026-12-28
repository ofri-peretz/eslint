/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: import-style
 *
 * Enforces how each configured module is imported: unassigned, default,
 * namespace or named. Out of the box `path` and `chalk` take a default import
 * and `util` takes named imports (`node:` spellings included).
 */
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
  staticString,
  objectKeyName,
} from '@interlace/eslint-devkit';
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';

type MessageIds = 'importStyle' | 'importStyleBanned';
type Style = 'unassigned' | 'default' | 'namespace' | 'named';
type ModuleStyles = Partial<Record<Style, boolean>>;

export interface Options {
  styles?: Record<string, ModuleStyles | false>;
  extendDefaultStyles?: boolean;
  checkImport?: boolean;
  checkDynamicImport?: boolean;
  checkExportFrom?: boolean;
  checkRequire?: boolean;
}

type RuleOptions = [Options?];

const STYLES: readonly Style[] = [
  'unassigned',
  'default',
  'namespace',
  'named',
];

const DEFAULT_STYLES: Record<string, ModuleStyles> = {
  chalk: { default: true },
  path: { default: true },
  util: { named: true },
};

/** Styles an `import` declaration uses; a type-only one uses none. */
function importStyles(node: TSESTree.ImportDeclaration): Style[] {
  if (node.importKind === 'type') return [];
  if (node.specifiers.length === 0) return ['unassigned'];
  return node.specifiers.flatMap((specifier): Style[] => {
    if (specifier.type === 'ImportDefaultSpecifier') return ['default'];
    if (specifier.type === 'ImportNamespaceSpecifier') return ['namespace'];
    if (specifier.importKind === 'type') return [];
    const { imported } = specifier;
    return imported.type === 'Identifier' && imported.name === 'default'
      ? ['default']
      : ['named'];
  });
}

function exportStyles(node: TSESTree.ExportNamedDeclaration): Style[] {
  if (node.specifiers.length === 0) return ['unassigned'];
  return node.specifiers.map((specifier) =>
    specifier.exported.type === 'Identifier' &&
    specifier.exported.name === 'default'
      ? 'default'
      : 'named',
  );
}

/** Styles of the binding a `require()` or `await import()` is assigned to. */
function targetStyles(target: TSESTree.Node): Style[] {
  if (target.type !== 'ObjectPattern') return ['namespace'];
  if (target.properties.length === 0) return ['unassigned'];
  return target.properties.flatMap((property): Style[] => {
    if (property.type === 'RestElement') return ['named'];
    const key = objectKeyName(property);
    if (key === null) return [];
    return [key === 'default' ? 'default' : 'named'];
  });
}

export const importStyle = createRule<RuleOptions, MessageIds>({
  name: 'import-style',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-import-next/docs/rules/import-style.md',
      description: 'Enforce the import style each module is meant to use',
    },
    messages: {
      importStyle: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Import style',
        description:
          'Use {{allowedStyles}} import for module `{{moduleName}}`.',
        severity: 'LOW',
        fix: 'Rewrite the import in an allowed style',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-import-next/docs/rules/import-style.md',
      }),
      importStyleBanned: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Every import style disabled',
        description:
          'All import styles are disabled for module `{{moduleName}}`.',
        severity: 'MEDIUM',
        fix: 'Remove the import, or use `no-restricted-imports` to ban the module',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-import-next/docs/rules/import-style.md',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          styles: {
            type: 'object',
            additionalProperties: {
              anyOf: [
                { type: 'boolean', enum: [false] },
                {
                  type: 'object',
                  additionalProperties: { type: 'boolean' },
                },
              ],
            },
          },
          extendDefaultStyles: { type: 'boolean' },
          checkImport: { type: 'boolean' },
          checkDynamicImport: { type: 'boolean' },
          checkExportFrom: { type: 'boolean' },
          checkRequire: { type: 'boolean' },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let allowed: Map<string, Set<Style>>;
    let banned: Set<string>;
    let checkImport: boolean;
    let checkDynamicImport: boolean;
    let checkExportFrom: boolean;
    let checkRequire: boolean;

    /** The string an expression always is: literals, `+`, and unchanged bindings. */
    function constantString(
      node: TSESTree.Node,
      seen: Set<TSESTree.Node> = new Set(),
    ): string | null {
      if (seen.has(node)) return null;
      seen.add(node);
      if (node.type === 'BinaryExpression' && node.operator === '+') {
        const left = constantString(node.left, new Set(seen));
        const right = constantString(node.right, new Set(seen));
        return left === null || right === null ? null : left + right;
      }
      if (node.type === 'TemplateLiteral') {
        let text = node.quasis[0]!.value.cooked as string;
        for (const [index, expression] of node.expressions.entries()) {
          const part = constantString(expression, new Set(seen));
          if (part === null) return null;
          text += part + (node.quasis[index + 1]!.value.cooked as string);
        }
        return text;
      }
      if (node.type !== 'Identifier') return staticString(node);
      let scope: TSESLint.Scope.Scope | null =
        context.sourceCode.getScope(node);
      while (scope && !scope.set.has(node.name)) scope = scope.upper;
      const variable = scope?.set.get(node.name);
      const def = variable?.defs[0];
      if (
        !variable ||
        def?.type !== 'Variable' ||
        !def.node.init ||
        def.node.id.type !== 'Identifier' ||
        variable.references.some((ref) => ref.isWrite() && !ref.init)
      ) {
        return null;
      }
      return constantString(def.node.init, seen);
    }

    function check(
      node: TSESTree.Node,
      source: TSESTree.Node,
      styles: Style[],
      isRequire = false,
    ) {
      const moduleName = constantString(source);
      if (moduleName === null) return;
      const key = moduleName.replace(/^node:/, '');
      const allowedStyles = allowed.get(key);
      if (!allowedStyles) return;
      if (allowedStyles.size === 0) {
        if (banned.has(key)) {
          context.report({
            node,
            messageId: 'importStyleBanned',
            data: { moduleName },
          });
        }
        return;
      }
      // `require()` has no interop: a default export may be the value itself.
      const fits = (style: Style) =>
        allowedStyles.has(style) ||
        (isRequire && style === 'namespace' && allowedStyles.has('default'));
      if (styles.every(fits)) return;
      context.report({
        node,
        messageId: 'importStyle',
        data: {
          allowedStyles: new Intl.ListFormat('en-US', {
            type: 'disjunction',
          }).format(allowedStyles),
          moduleName,
        },
      });
    }

    const isRequireCall = (
      node: TSESTree.Node | null,
    ): node is TSESTree.CallExpression =>
      node?.type === 'CallExpression' &&
      node.callee.type === 'Identifier' &&
      node.callee.name === 'require' &&
      node.arguments.length > 0;

    return {
      before() {
        const [options = {}] = context.options;
        const { styles = {}, extendDefaultStyles = true }: Options = options;
        ({
          checkImport = true,
          checkDynamicImport = true,
          checkExportFrom = false,
          checkRequire = true,
        } = options);

        const merged = new Map<string, ModuleStyles>(
          Object.entries(extendDefaultStyles ? DEFAULT_STYLES : {}),
        );
        for (const [name, value] of Object.entries(styles)) {
          if (value === false && extendDefaultStyles) merged.set(name, {});
          else merged.set(name, { ...merged.get(name), ...value });
        }
        allowed = new Map();
        banned = new Set();
        for (const [name, value] of merged) {
          allowed.set(name, new Set(STYLES.filter((style) => value[style])));
          if (STYLES.every((style) => value[style] === false)) {
            banned.add(name);
          }
        }
      },
      ImportDeclaration(node: TSESTree.ImportDeclaration) {
        if (checkImport) check(node, node.source, importStyles(node));
      },
      ImportExpression(node: TSESTree.ImportExpression) {
        if (!checkDynamicImport) return;
        const { parent } = node;
        // `x = await import()` is judged by its binding, below.
        if (
          parent.type === 'AwaitExpression' &&
          parent.parent.type === 'VariableDeclarator'
        ) {
          return;
        }
        check(node, node.source, ['unassigned']);
      },
      ExportAllDeclaration(node: TSESTree.ExportAllDeclaration) {
        if (checkExportFrom) check(node, node.source, ['namespace']);
      },
      ExportNamedDeclaration(node: TSESTree.ExportNamedDeclaration) {
        if (checkExportFrom && node.source) {
          check(node, node.source, exportStyles(node));
        }
      },
      CallExpression(node: TSESTree.CallExpression) {
        if (
          checkRequire &&
          isRequireCall(node) &&
          node.arguments.length === 1 &&
          node.parent.type === 'ExpressionStatement'
        ) {
          check(node, node.arguments[0], ['unassigned'], true);
        }
      },
      VariableDeclarator(node: TSESTree.VariableDeclarator) {
        const { init, id } = node;
        if (
          checkDynamicImport &&
          init?.type === 'AwaitExpression' &&
          init.argument.type === 'ImportExpression'
        ) {
          check(node, init.argument.source, targetStyles(id));
        } else if (checkRequire && isRequireCall(init)) {
          check(node, init.arguments[0], targetStyles(id), true);
        }
      },
    };
  },
});
