import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'logical' | 'ternary';
type RuleOptions = [('logical' | 'ternary')?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/consistent-conditional-object-spread.md';

const isEmpty = (node: TSESTree.Expression) =>
  (node.type === 'ObjectExpression' && node.properties.length === 0) ||
  (node.type === 'Identifier' && node.name === 'undefined') ||
  (node.type === 'Literal' && node.raw === 'null');

export const consistentConditionalObjectSpread = createRule<
  RuleOptions,
  MessageIds
>({
  name: 'consistent-conditional-object-spread',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'Conditional object spreads use one style',
    },
    messages: {
      logical: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Conditional spread written as a ternary',
        description: 'Conditional spread written as a ternary',
        severity: 'LOW',
        fix: 'Write ...(condition && object)',
        documentationLink: DOCS,
      }),
      ternary: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Conditional spread written with &&',
        description: 'Conditional spread written with &&',
        severity: 'LOW',
        fix: 'Write ...(condition ? object : {})',
        documentationLink: DOCS,
      }),
    },
    schema: [{ type: 'string', enum: ['logical', 'ternary'] }],
  },
  defaultOptions: ['logical'],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const text = (node: TSESTree.Node) => context.sourceCode.getText(node);
    // The test only asks whether the spread value is there: `x`, `x != null`.
    const guardsItself = (
      test: TSESTree.Expression,
      value: TSESTree.Expression,
      whenTrue: boolean,
    ) => {
      if (test.type === 'UnaryExpression' && test.operator === '!')
        return !whenTrue && text(test.argument) === text(value);
      if (test.type === 'BinaryExpression' && /^[!=]==?$/.test(test.operator))
        return (
          whenTrue === test.operator.startsWith('!') &&
          isEmpty(test.right) &&
          text(test.left) === text(value)
        );
      return whenTrue && text(test) === text(value);
    };

    return {
      SpreadElement(node: TSESTree.SpreadElement) {
        if (node.parent.type !== 'ObjectExpression') return;
        const arg = node.argument;
        if ((context.options[0] ?? 'logical') === 'ternary') {
          if (
            arg.type === 'LogicalExpression' &&
            arg.operator === '&&' &&
            !isEmpty(arg.right) &&
            !guardsItself(arg.left, arg.right, true)
          )
            context.report({ node: arg, messageId: 'ternary' });
          return;
        }
        if (arg.type !== 'ConditionalExpression') return;
        const emptyElse = isEmpty(arg.alternate);
        if (emptyElse === isEmpty(arg.consequent)) return;
        const kept = emptyElse ? arg.consequent : arg.alternate;
        if (!guardsItself(arg.test, kept, emptyElse))
          context.report({ node: arg, messageId: 'logical' });
      },
    };
  },
});
