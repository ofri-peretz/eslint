import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'assigned';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-undefined-assignment.md';

const isUndefined = (n: TSESTree.Node | null): boolean =>
  n?.type === 'Identifier' && n.name === 'undefined';

export const noUndefinedAssignment = createRule<RuleOptions, MessageIds>({
  name: 'no-undefined-assignment',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        '`undefined` is not assigned: declare without a value, or `delete` the property',
    },
    messages: {
      assigned: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Assignment of undefined',
        description: 'Assigning `undefined` keeps the key and hides the intent',
        severity: 'LOW',
        fix: 'Leave the variable uninitialised, `delete` the property, or use `null` on purpose',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      AssignmentExpression(node: TSESTree.AssignmentExpression) {
        if (node.operator === '=' && isUndefined(node.right))
          context.report({ node, messageId: 'assigned' });
      },
      VariableDeclarator(node: TSESTree.VariableDeclarator) {
        if (isUndefined(node.init))
          context.report({ node, messageId: 'assigned' });
      },
    };
  },
});
