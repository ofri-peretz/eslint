import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  objectKeyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'emptyAttributes';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/require-module-attributes.md';

/** `with {}` / `assert {}` after the module source, comments allowed inside. */
const EMPTY_CLAUSE = /^\s*(?:with|assert)\s*\{(?:\s|\/\*[\s\S]*?\*\/)*\}/;

export const requireModuleAttributes = createRule<RuleOptions, MessageIds>({
  name: 'require-module-attributes',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description: 'Disallow an empty import attributes clause (`with {}`)',
    },
    messages: {
      emptyAttributes: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Empty import attributes',
        description:
          'This {{type}} has an empty attributes clause, which asserts nothing',
        severity: 'LOW',
        fix: 'Delete the clause, or name the attribute (`with { type: "json" }`)',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const checkStatement = (
      node:
        | TSESTree.ImportDeclaration
        | TSESTree.ExportAllDeclaration
        | TSESTree.ExportNamedDeclaration,
      type: string,
    ) => {
      if (!node.source) return;
      const after = context.sourceCode
        .getText()
        .slice(node.source.range[1], node.range[1]);
      const clause = EMPTY_CLAUSE.exec(after);
      if (clause)
        context.report({
          node,
          messageId: 'emptyAttributes',
          data: { type },
          // a comment inside the clause would be left pointing at nothing
          fix: clause[0].includes('/*')
            ? null
            : (fixer) =>
                fixer.removeRange([
                  node.source!.range[1],
                  node.source!.range[1] + clause[0].length,
                ]),
        });
    };
    return {
      ImportDeclaration: (node: TSESTree.ImportDeclaration) =>
        checkStatement(node, 'import statement'),
      ExportAllDeclaration: (node: TSESTree.ExportAllDeclaration) =>
        checkStatement(node, 'export statement'),
      ExportNamedDeclaration: (node: TSESTree.ExportNamedDeclaration) =>
        checkStatement(node, 'export statement'),
      ImportExpression(node: TSESTree.ImportExpression) {
        const options = (node as { options?: TSESTree.Node | null }).options;
        if (options?.type !== AST_NODE_TYPES.ObjectExpression) return;
        for (const property of options.properties) {
          if (
            property.type === AST_NODE_TYPES.Property &&
            ['with', 'assert'].includes(objectKeyName(property) ?? '') && // @vocabulary ECMAScript import attributes keyword
            property.value.type === AST_NODE_TYPES.ObjectExpression &&
            property.value.properties.length === 0
          )
            context.report({
              node: property,
              messageId: 'emptyAttributes',
              data: { type: 'import expression' },
            });
        }
      },
    };
  },
});
