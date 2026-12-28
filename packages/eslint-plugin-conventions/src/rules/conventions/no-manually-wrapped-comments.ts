import type { TSESLint } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'wrapped';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-manually-wrapped-comments.md';

const DIRECTIVE = /eslint|ts-ignore|ts-expect|prettier|istanbul|v8 ignore|@/;

export const noManuallyWrappedComments = createRule<RuleOptions, MessageIds>({
  name: 'no-manually-wrapped-comments',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'Comment sentences are not wrapped by hand',
    },
    messages: {
      wrapped: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Sentence wrapped across line comments',
        description: 'Sentence wrapped across line comments',
        severity: 'LOW',
        fix: 'Join the sentence onto one line',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      Program() {
        const comments = context.sourceCode.getAllComments();
        let reported = 0;
        for (let index = 1; index < comments.length; index++) {
          const previous = comments[index - 1]!;
          const comment = comments[index]!;
          const { line } = comment.loc.start;
          if (
            previous.type !== 'Line' ||
            comment.type !== 'Line' ||
            line !== previous.loc.start.line + 1 ||
            line === reported + 1
          ) {
            if (line === reported + 1) reported = line;
            continue;
          }
          const above = previous.value.trim();
          const below = comment.value.trim();
          // Both lines must read as one sentence of prose.
          if (
            /^\p{Lu}\p{L}+ \p{Ll}/u.test(above) &&
            !/[.!?:;{})]$/.test(above) &&
            /^\p{Ll}[\p{Ll}\d'-]*,? \p{L}/u.test(below) &&
            !DIRECTIVE.test(above)
          ) {
            context.report({ loc: previous.loc, messageId: 'wrapped' });
            reported = line;
          }
        }
      },
    };
  },
});
