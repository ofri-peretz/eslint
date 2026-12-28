import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'forEach';
type RuleOptions = [{ ignore?: string[] }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-for-each.md';

const DEFAULT_IGNORE = ['Children', 'React.Children', 'R', 'pIteration'];

export const noForEach = createRule<RuleOptions, MessageIds>({
  name: 'no-for-each',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'Iteration uses for...of instead of forEach()',
    },
    messages: {
      forEach: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'forEach() call',
        description: 'forEach() call',
        severity: 'LOW',
        fix: 'Use `for (const item of items)`',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: { ignore: { type: 'array', items: { type: 'string' } } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        if (
          callee.type !== 'MemberExpression' ||
          propertyName(callee) !== 'forEach'
        )
          return;
        const { object } = callee;
        const [callback] = node.arguments;
        if (!callback || node.arguments.length > 2) return;
        if (callback.type === 'Literal') return;
        // `Children.forEach` walks React's opaque structure; for...of cannot.
        const name = context.sourceCode.getText(object);
        if ((context.options[0]?.ignore ?? DEFAULT_IGNORE).includes(name))
          return;
        context.report({
          node: callee.property,
          messageId: 'forEach',
        });
      },
    };
  },
});
