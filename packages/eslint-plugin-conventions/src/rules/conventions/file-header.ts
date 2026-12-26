import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'missing' | 'mismatch';
type RuleOptions = [{ headerFormat?: string; isRegularExpression?: boolean }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/file-header.md';

export const fileHeader = createRule<RuleOptions, MessageIds>({
  name: 'file-header',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'A file starts with a header comment matching a configured format (off until one is set)',
    },
    messages: {
      missing: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Missing file header',
        description: 'The file does not start with a header comment',
        severity: 'LOW',
        fix: 'Add the configured header comment as the first thing in the file',
        documentationLink: DOCS,
      }),
      mismatch: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'File header does not match',
        description: 'The first comment does not match the configured header',
        severity: 'LOW',
        fix: 'Change the first comment to the configured header',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          headerFormat: { type: 'string' },
          isRegularExpression: { type: 'boolean' },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      Program(program: TSESTree.Program) {
        const o = context.options[0];
        if (!o?.headerFormat) return;
        const sc = context.sourceCode;
        const first = sc.getFirstToken(program);
        const header = sc
          .getAllComments()
          .find(
            (c) =>
              (c.type as string) !== 'Shebang' &&
              (!first || c.range[1] <= first.range[0]),
          );
        const loc = { line: 1, column: 0 };
        if (!header)
          return context.report({
            loc: { start: loc, end: loc },
            messageId: 'missing',
          });
        const ok = o.isRegularExpression
          ? new RegExp(o.headerFormat).test(header.value)
          : header.value.trim() === o.headerFormat.trim();
        if (!ok) context.report({ loc: header.loc, messageId: 'mismatch' });
      },
    };
  },
});
