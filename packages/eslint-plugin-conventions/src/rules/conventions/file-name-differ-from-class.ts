import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'differ';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/file-name-differ-from-class.md';

const squash = (s: string) => s.toLowerCase().replace(/[-_.]/g, '');

export const fileNameDifferFromClass = createRule<RuleOptions, MessageIds>({
  name: 'file-name-differ-from-class',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        "A file's default export is named after the file (`index` files are exempt)",
    },
    messages: {
      differ: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Default export name differs from the file name',
        description: '`{{name}}` is the default export of `{{file}}`',
        severity: 'LOW',
        fix: 'Rename the file or the export so they match',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      ExportDefaultDeclaration(node: TSESTree.ExportDefaultDeclaration) {
        const d = node.declaration;
        const id =
          d.type === 'Identifier'
            ? d
            : d.type === 'ClassDeclaration' || d.type === 'FunctionDeclaration'
              ? d.id
              : null;
        if (!id) return;
        const file = context.filename.split(/[\\/]/).pop() as string;
        const base = file.replace(/\.[^.]*$/, '');
        if (
          base === 'index' ||
          base === '' ||
          file.startsWith('<') ||
          // Framework route files (`[id]`, `+page`, `_app`) and `*.config` files
          // are named by the tool that loads them.
          /^[+_]|\[|\.config$/.test(base)
        )
          return;
        if (squash(base) !== squash(id.name))
          context.report({
            node: id,
            messageId: 'differ',
            data: { name: id.name, file },
          });
      },
    };
  },
});
