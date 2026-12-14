import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'todoTag';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-todo-tag.md';

/** `todo` as its own word, any case. A Jira-style key on the line (`PROJ-12`) means it is tracked. */
const TODO = /(?<![a-z])todo(?![a-z])/i;
const TRACKED = /\b[A-Z][A-Z0-9]+-\d+\b/;

export const noTodoTag = createRule<RuleOptions, MessageIds>({
  name: 'no-todo-tag',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'Disallow TODO comments that name no ticket',
    },
    messages: {
      todoTag: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Untracked TODO',
        description:
          'This TODO names no ticket, so nothing will bring anyone back to it',
        severity: 'LOW',
        fix: 'Do the work, or add a ticket key (`TODO PROJ-123: …`)',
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
          const text = comment.value;
          if (/^\s*eslint-(?:en|dis)able/.test(text)) continue;
          const line = text.split('\n').find((l) => TODO.test(l));
          if (line && !TRACKED.test(line))
            context.report({ loc: comment.loc, messageId: 'todoTag' });
        }
      },
    };
  },
});
