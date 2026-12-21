import type { TSESLint } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'matched';
type RuleOptions = [
  { regularExpression?: string; flags?: string; message?: string }?,
];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/comment-regex.md';

export const commentRegex = createRule<RuleOptions, MessageIds>({
  name: 'comment-regex',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Comments do not match a configured regular expression (off until one is set)',
    },
    messages: {
      matched: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Comment matches a forbidden pattern',
        description: '{{message}}',
        severity: 'LOW',
        fix: 'Reword or remove the comment',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          regularExpression: { type: 'string' },
          flags: { type: 'string' },
          message: { type: 'string' },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      Program() {
        const o = context.options[0];
        if (!o?.regularExpression) return;
        let re: RegExp;
        try {
          re = new RegExp(o.regularExpression, o.flags);
        } catch (e) {
          throw new Error(
            `conventions/comment-regex: invalid "regularExpression" ${JSON.stringify(o.regularExpression)}: ${(e as Error).message}`,
          );
        }
        const message =
          o.message ?? `The comment matches /${o.regularExpression}/`;
        for (const c of context.sourceCode.getAllComments()) {
          re.lastIndex = 0;
          if (re.test(c.value))
            context.report({
              loc: c.loc,
              messageId: 'matched',
              data: { message },
            });
        }
      },
    };
  },
});
