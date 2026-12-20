import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'unnecessaryGetTime';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/consistent-date-clone.md';

export const consistentDateClone = createRule<RuleOptions, MessageIds>({
  name: 'consistent-date-clone',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Prefer `new Date(date)` over `new Date(date.getTime())` when cloning',
    },
    messages: {
      unnecessaryGetTime: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Unnecessary getTime()',
        description:
          '`new Date(x.getTime())` clones a Date the long way; the constructor accepts the Date itself',
        severity: 'LOW',
        fix: 'Pass the Date directly: `new Date(x)`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      NewExpression(node: TSESTree.NewExpression) {
        if (
          node.callee.type !== AST_NODE_TYPES.Identifier ||
          node.callee.name !== 'Date' ||
          node.arguments.length !== 1
        )
          return;
        const [arg] = node.arguments;
        if (
          arg.type !== AST_NODE_TYPES.CallExpression ||
          arg.optional ||
          arg.arguments.length !== 0 ||
          arg.callee.type !== AST_NODE_TYPES.MemberExpression ||
          arg.callee.optional ||
          propertyName(arg.callee) !== 'getTime'
        )
          return;
        const { sourceCode } = context;
        const object = arg.callee.object;
        const hasComment = sourceCode.getCommentsInside(arg).length > 0;
        context.report({
          node: arg,
          messageId: 'unnecessaryGetTime',
          fix: hasComment
            ? null
            : (fixer) => fixer.replaceText(arg, sourceCode.getText(object)),
        });
      },
    };
  },
});
