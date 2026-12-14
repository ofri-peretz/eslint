import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  staticString,
} from '@interlace/eslint-devkit';

type MessageIds = 'uselessReExport';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-useless-re-export.md';

/** `source` plus its import attributes: two re-exports match only when both agree. */
const sourceKey = (
  node: TSESTree.ExportAllDeclaration | TSESTree.ExportNamedDeclaration,
): string =>
  JSON.stringify([
    node.source?.value,
    (node as { attributes: TSESTree.ImportAttribute[] }).attributes.map((a) => [
      staticString(a.key) ?? (a.key as TSESTree.Identifier).name,
      (a.value as TSESTree.StringLiteral).value,
    ]),
  ]);

export const noUselessReExport = createRule<RuleOptions, MessageIds>({
  name: 'no-useless-re-export',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Disallow `export { a } from "x"` in a file that already has `export * from "x"`',
    },
    messages: {
      uselessReExport: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless re-export',
        description:
          '`{{name}}` is already re-exported by `export * from "{{source}}"` in this file',
        severity: 'LOW',
        fix: 'Delete this specifier; the wildcard export already covers it',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      Program(program: TSESTree.Program) {
        // value wildcards cover everything; type wildcards cover only type specifiers
        const wildcards = new Map<string, { type: boolean }>();
        for (const node of program.body) {
          if (
            node.type !== AST_NODE_TYPES.ExportAllDeclaration ||
            node.exported
          )
            continue;
          const key = sourceKey(node);
          const prior = wildcards.get(key);
          if (!prior || prior.type)
            wildcards.set(key, { type: node.exportKind === 'type' });
        }
        if (wildcards.size === 0) return;

        for (const node of program.body) {
          if (
            node.type !== AST_NODE_TYPES.ExportNamedDeclaration ||
            !node.source
          )
            continue;
          const wildcard = wildcards.get(sourceKey(node));
          if (!wildcard) continue;
          for (const specifier of node.specifiers) {
            const local =
              specifier.local.type === AST_NODE_TYPES.Identifier
                ? specifier.local.name
                : String(specifier.local.value);
            const exported =
              specifier.exported.type === AST_NODE_TYPES.Identifier
                ? specifier.exported.name
                : String(specifier.exported.value);
            // `default` is never re-exported by `export *`; a rename adds a name
            if (
              local === 'default' ||
              exported === 'default' ||
              local !== exported
            )
              continue;
            const isType =
              node.exportKind === 'type' || specifier.exportKind === 'type';
            // a type-only wildcard does not carry value exports
            if (wildcard.type && !isType) continue;
            context.report({
              node: specifier,
              messageId: 'uselessReExport',
              data: { name: exported, source: String(node.source.value) },
            });
          }
        }
      },
    };
  },
});
