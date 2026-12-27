import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'implicit';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/explicit-length-check.md';

export const explicitLengthCheck = createRule<RuleOptions, MessageIds>({
  name: 'explicit-length-check',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'A length or size check says what it compares against',
    },
    messages: {
      implicit: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: '.length or .size tested for truthiness',
        description: '.length or .size tested for truthiness',
        severity: 'LOW',
        fix: 'Compare explicitly, for example `.length > 0` or `.length === 0`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const report = (node: TSESTree.Node) => {
      if (node.type === 'LogicalExpression') {
        report(node.left);
        report(node.right);
        return;
      }
      const inner = node.type === 'ChainExpression' ? node.expression : node;
      if (
        inner.type === 'MemberExpression' &&
        // @vocabulary ECMAScript: `length` on arrays and strings, `size` on Map and Set
        ['length', 'size'].includes(propertyName(inner) ?? '')
      )
        context.report({ node: inner, messageId: 'implicit' });
    };
    const test = (node: { test: TSESTree.Expression | null }) => {
      if (node.test) report(node.test);
    };
    return {
      IfStatement: test,
      ConditionalExpression: test,
      WhileStatement: test,
      DoWhileStatement: test,
      ForStatement: test,
      UnaryExpression(node: TSESTree.UnaryExpression) {
        if (node.operator === '!') report(node.argument);
      },
      'CallExpression[callee.name="Boolean"]'(node: TSESTree.CallExpression) {
        if (node.arguments[0]) report(node.arguments[0]);
      },
    };
  },
});
