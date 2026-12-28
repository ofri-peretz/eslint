import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'ignored' | 'property';
type RuleOptions = [{ maximumIgnoredElements?: number }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-unreadable-array-destructuring.md';

export const noUnreadableArrayDestructuring = createRule<
  RuleOptions,
  MessageIds
>({
  name: 'no-unreadable-array-destructuring',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: { url: DOCS, description: 'Array destructuring stays readable' },
    messages: {
      ignored: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Too many skipped elements in a destructuring',
        description: 'Too many skipped elements in a destructuring',
        severity: 'LOW',
        fix: 'Use an index or `slice()`',
        documentationLink: DOCS,
      }),
      property: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Destructuring into an object property',
        description: 'Destructuring into an object property',
        severity: 'LOW',
        fix: 'Destructure into a variable first',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: { maximumIgnoredElements: { type: 'integer', minimum: 0 } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      ArrayPattern(node: TSESTree.ArrayPattern) {
        const max = context.options[0]?.maximumIgnoredElements ?? 1;
        let run = 0;
        for (const element of node.elements) {
          run = element ? 0 : run + 1;
          if (run > max) {
            context.report({ node, messageId: 'ignored' });
            break;
          }
        }
        if (
          node.elements.some((element) => element?.type === 'MemberExpression')
        )
          context.report({ node, messageId: 'property' });
      },
    };
  },
});
