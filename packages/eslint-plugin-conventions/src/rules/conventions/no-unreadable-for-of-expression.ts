import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'complex';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-unreadable-for-of-expression.md';

export const noUnreadableForOfExpression = createRule<RuleOptions, MessageIds>({
  name: 'no-unreadable-for-of-expression',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'A for...of header iterates a simple expression',
    },
    messages: {
      complex: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Complex expression in a for...of header',
        description: 'Complex expression in a for...of header',
        severity: 'LOW',
        fix: 'Assign the iterable to a variable first',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const unwrap = (node: TSESTree.Node): TSESTree.Node =>
      node.type === 'AwaitExpression' ||
      node.type === 'ChainExpression' ||
      node.type === 'TSAsExpression' ||
      node.type === 'TSNonNullExpression'
        ? unwrap(
            node.type === 'AwaitExpression' ? node.argument : node.expression,
          )
        : node;
    const reference = (node: TSESTree.Node): boolean =>
      node.type === 'Identifier' ||
      node.type === 'ThisExpression' ||
      node.type === 'Super' ||
      (node.type === 'MemberExpression' &&
        !node.computed &&
        !node.optional &&
        reference(unwrap(node.object)));
    const call = (node: TSESTree.Node, depth: number): boolean =>
      node.type === 'CallExpression' &&
      !node.optional &&
      reference(node.callee) &&
      node.arguments.every((argument) => simple(argument, depth - 1));
    // A call may take simple arguments, one of which may be a no-argument call.
    const simple = (node: TSESTree.Node, depth: number): boolean => {
      const inner = unwrap(node);
      return (
        reference(inner) ||
        inner.type === 'Literal' ||
        inner.type === 'TemplateLiteral' ||
        (inner.type === 'ArrayExpression' && depth > 0) ||
        (depth > 0 && call(inner, depth)) ||
        (inner.type === 'CallExpression' &&
          !inner.optional &&
          !inner.arguments.length &&
          reference(inner.callee))
      );
    };
    return {
      ForOfStatement(node: TSESTree.ForOfStatement) {
        if (!simple(node.right, 2))
          context.report({ node: node.right, messageId: 'complex' });
      },
    };
  },
});
