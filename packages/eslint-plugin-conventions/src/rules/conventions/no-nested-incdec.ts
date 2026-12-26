import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'nested';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-nested-incdec.md';

export const noNestedIncdec = createRule<RuleOptions, MessageIds>({
  name: 'no-nested-incdec',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        '`++` and `--` are statements of their own, not part of a larger expression',
    },
    messages: {
      nested: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Increment or decrement inside an expression',
        description:
          '`{{op}}` is nested in a larger expression; the order of evaluation is easy to misread',
        severity: 'LOW',
        fix: 'Move the `{{op}}` into its own statement',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    // `i++;`, `for (;; i++)` and `for (;; i++, j--)` are the accepted forms.
    const standalone = (n: TSESTree.UpdateExpression): boolean => {
      const p = n.parent;
      if (p.type === 'ExpressionStatement') return true;
      if (p.type === 'ForStatement') return p.update === n;
      return (
        p.type === 'SequenceExpression' &&
        p.parent.type === 'ForStatement' &&
        p.parent.update === p
      );
    };
    return {
      UpdateExpression(node: TSESTree.UpdateExpression) {
        if (!standalone(node))
          context.report({
            node,
            messageId: 'nested',
            data: { op: node.operator },
          });
      },
    };
  },
});
