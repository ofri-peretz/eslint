import type { TSESLint } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'asterisk';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-asterisk-prefix-in-documentation-comments.md';

export const noAsteriskPrefixInDocumentationComments = createRule<
  RuleOptions,
  MessageIds
>({
  name: 'no-asterisk-prefix-in-documentation-comments',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'Documentation comments have no leading asterisks',
    },
    messages: {
      asterisk: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Asterisk-prefixed documentation comment',
        description: 'Asterisk-prefixed documentation comment',
        severity: 'LOW',
        fix: 'Remove the leading asterisks',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (comment.type !== 'Block' || !comment.value.startsWith('*'))
            continue;
          const lines = comment.value.split('\n').slice(1, -1);
          if (
            lines.length &&
            lines.every((line) => line.trim().startsWith('*'))
          )
            context.report({ loc: comment.loc, messageId: 'asterisk' });
        }
      },
    };
  },
});
