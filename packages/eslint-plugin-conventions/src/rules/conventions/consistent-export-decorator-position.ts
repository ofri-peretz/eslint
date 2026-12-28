import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'position';
type RuleOptions = [('above' | 'before' | 'after')?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/consistent-export-decorator-position.md';

export const consistentExportDecoratorPosition = createRule<
  RuleOptions,
  MessageIds
>({
  name: 'consistent-export-decorator-position',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Decorators of an exported class sit in one position relative to export',
    },
    messages: {
      position: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Export decorator in an unexpected position',
        description: 'Export decorator in an unexpected position',
        severity: 'LOW',
        fix: 'Put the decorator {{expected}} the export keyword',
        documentationLink: DOCS,
      }),
    },
    schema: [{ type: 'string', enum: ['above', 'before', 'after'] }],
  },
  defaultOptions: ['above'],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const check = (
      node: TSESTree.ExportNamedDeclaration | TSESTree.ExportDefaultDeclaration,
    ) => {
      const { declaration } = node;
      if (declaration?.type !== 'ClassDeclaration') return;
      const expected = context.options[0] ?? 'above';
      const keyword = context.sourceCode
        .getTokens(node)
        .find((token) => token.value === 'export')!;
      const wrong = declaration.decorators?.find((decorator) => {
        if (decorator.range[0] > keyword.range[0]) return expected !== 'after';
        const sameLine = decorator.loc.end.line === keyword.loc.start.line;
        return expected !== (sameLine ? 'before' : 'above');
      });
      if (wrong)
        context.report({
          node: wrong,
          messageId: 'position',
          data: { expected },
        });
    };

    return { ExportNamedDeclaration: check, ExportDefaultDeclaration: check };
  },
});
