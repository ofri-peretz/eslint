import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'preferExportFrom';
type RuleOptions = [{ checkUsedVariables?: boolean }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/prefer-export-from.md';

const IMPORT_KINDS = new Set<string>([
  AST_NODE_TYPES.ImportSpecifier,
  AST_NODE_TYPES.ImportDefaultSpecifier,
  AST_NODE_TYPES.ImportNamespaceSpecifier,
]);

export const preferExportFrom = createRule<RuleOptions, MessageIds>({
  name: 'prefer-export-from',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Prefer `export { a } from "x"` over importing a binding only to export it',
    },
    messages: {
      preferExportFrom: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Import only to re-export',
        description:
          '`{{name}}` is imported from "{{source}}" and then exported, in two statements',
        severity: 'LOW',
        fix: 'Replace both with `export { {{name}} } from "{{source}}"`',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: { checkUsedVariables: { type: 'boolean' } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ checkUsedVariables: true }],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** The import declaration that binds `name` at module scope, or null. */
    const importOf = (node: TSESTree.Node, name: string) => {
      const variable = context.sourceCode.getScope(node).set.get(name);
      const def = variable?.defs[0];
      if (!variable || !def || !IMPORT_KINDS.has(def.node.type)) return null;
      return {
        variable,
        declaration: def.parent as TSESTree.ImportDeclaration,
      };
    };

    const check = (
      node: TSESTree.Node,
      name: string,
      reportNode: TSESTree.Node,
    ) => {
      const found = importOf(node, name);
      if (!found || found.declaration.importKind === 'type') return;
      const { checkUsedVariables = true } = context.options[0] ?? {};
      // references: the export itself is one; any other is a real use
      const uses = found.variable.references.filter(
        (r) => r.identifier !== (reportNode as TSESTree.Node),
      ).length;
      if (!checkUsedVariables && uses > 1) return;
      context.report({
        node: reportNode,
        messageId: 'preferExportFrom',
        data: { name, source: String(found.declaration.source.value) },
      });
    };

    return {
      ExportNamedDeclaration(node: TSESTree.ExportNamedDeclaration) {
        if (node.source || node.declaration) return;
        for (const specifier of node.specifiers)
          check(node, (specifier.local as TSESTree.Identifier).name, specifier);
      },
      ExportDefaultDeclaration(node: TSESTree.ExportDefaultDeclaration) {
        if (node.declaration.type === AST_NODE_TYPES.Identifier)
          check(node, node.declaration.name, node);
      },
    };
  },
});
