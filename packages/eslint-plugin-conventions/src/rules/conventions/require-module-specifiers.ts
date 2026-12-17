import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'emptySpecifiers';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/require-module-specifiers.md';

export const requireModuleSpecifiers = createRule<RuleOptions, MessageIds>({
  name: 'require-module-specifiers',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'Disallow `import {} from "x"` and `export {} from "x"`',
    },
    messages: {
      emptySpecifiers: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Empty module specifiers',
        description:
          '`{{kind}}` with empty braces from "{{source}}" does nothing a side-effect import would not say plainly',
        severity: 'LOW',
        fix: "Write `import 'x'` for the side effect, or delete the statement",
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const report = (
      node: TSESTree.ImportDeclaration | TSESTree.ExportNamedDeclaration,
      kind: string,
    ) =>
      context.report({
        node,
        messageId: 'emptySpecifiers',
        data: { kind, source: String(node.source?.value) },
      });
    return {
      ImportDeclaration(node: TSESTree.ImportDeclaration) {
        if (
          node.specifiers.some((s) => s.type === AST_NODE_TYPES.ImportSpecifier)
        )
          return;
        // `import 'x'` has no braces; `import a, {} from 'x'` and `import {} from 'x'` do
        const before = context.sourceCode
          .getText()
          .slice(node.range[0], node.source.range[0]);
        if (/\{\s*\}/.test(before.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')))
          report(node, 'import');
      },
      ExportNamedDeclaration(node: TSESTree.ExportNamedDeclaration) {
        // a bare `export {}` marks a file as a module, so only the `from` form is reported
        if (node.source && !node.declaration && node.specifiers.length === 0)
          report(node, 'export');
      },
    };
  },
});
