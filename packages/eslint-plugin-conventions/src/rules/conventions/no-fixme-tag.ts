import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'fixmeTag';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-fixme-tag.md';

/** `fixme` as its own word, any case. */
const FIXME = /(?<![a-z])fixme(?![a-z])/i;

export const noFixmeTag = createRule<RuleOptions, MessageIds>({
  name: 'no-fixme-tag',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: { url: DOCS, description: 'Disallow FIXME comments' },
    messages: {
      fixmeTag: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'FIXME comment',
        description:
          'A FIXME marks code its author knew was broken and shipped anyway',
        severity: 'MEDIUM',
        fix: 'Fix it now, or file a ticket and replace the comment with its key',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments() as TSESTree.Comment[]) {
          if (/^\s*eslint-(?:en|dis)able/.test(comment.value)) continue;
          if (FIXME.test(comment.value))
            context.report({ loc: comment.loc, messageId: 'fixmeTag' });
        }
      },
    };
  },
});
