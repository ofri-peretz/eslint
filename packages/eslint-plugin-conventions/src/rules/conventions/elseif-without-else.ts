import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'missingElse';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/elseif-without-else.md';

export const elseifWithoutElse = createRule<RuleOptions, MessageIds>({
  name: 'elseif-without-else',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'An `if … else if` chain ends with an `else`',
    },
    messages: {
      missingElse: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'if … else if chain has no final else',
        description: 'A case nobody listed falls through silently',
        severity: 'LOW',
        fix: 'Add an `else` that handles, or documents, the remaining cases',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      IfStatement(n: TSESTree.IfStatement) {
        if (
          n.parent.type === 'IfStatement' &&
          n.parent.alternate === n &&
          !n.alternate
        )
          context.report({ node: n, messageId: 'missingElse' });
      },
    };
  },
});
