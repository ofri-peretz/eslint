import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'thisAssigned';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-this-assignment.md';

export const noThisAssignment = createRule<RuleOptions, MessageIds>({
  name: 'no-this-assignment',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: { url: DOCS, description: 'this is not copied into a variable' },
    messages: {
      thisAssigned: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'this assigned to a variable',
        description: 'this assigned to a variable',
        severity: 'LOW',
        fix: 'Use an arrow function, which keeps `this`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const check = (
      target: TSESTree.Node,
      value: TSESTree.Node | null,
      node: TSESTree.Node,
    ) => {
      if (value?.type === 'ThisExpression' && target.type === 'Identifier')
        context.report({ node, messageId: 'thisAssigned' });
    };
    return {
      VariableDeclarator: (node: TSESTree.VariableDeclarator) =>
        check(node.id, node.init, node),
      AssignmentExpression: (node: TSESTree.AssignmentExpression) =>
        check(node.left, node.right, node),
    };
  },
});
