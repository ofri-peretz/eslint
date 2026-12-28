import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'member';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-await-expression-member.md';

export const noAwaitExpressionMember = createRule<RuleOptions, MessageIds>({
  name: 'no-await-expression-member',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'An awaited value is named before it is read',
    },
    messages: {
      member: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Property read directly from an await expression',
        description: 'Property read directly from an await expression',
        severity: 'LOW',
        fix: 'Assign the awaited value to a variable first',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      'MemberExpression > AwaitExpression.object'(
        node: TSESTree.AwaitExpression,
      ) {
        context.report({
          node: (node.parent as TSESTree.MemberExpression).property,
          messageId: 'member',
        });
      },
    };
  },
});
