import type { TSESLint } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'nosonar';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-sonar-comments.md';

export const noSonarComments = createRule<RuleOptions, MessageIds>({
  name: 'no-sonar-comments',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'No `NOSONAR` comments: they silence an analyzer for the whole line',
    },
    messages: {
      nosonar: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'NOSONAR comment',
        description:
          'A `NOSONAR` comment hides every analyzer issue on its line',
        severity: 'LOW',
        fix: 'Fix the issue, or suppress the one rule with a reason',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      Program() {
        for (const c of context.sourceCode.getAllComments())
          if (/\bNOSONAR\b/i.test(c.value))
            context.report({ loc: c.loc, messageId: 'nosonar' });
      },
    };
  },
});
