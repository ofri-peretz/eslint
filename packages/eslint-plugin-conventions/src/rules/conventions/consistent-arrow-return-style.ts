import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'explicit' | 'implicit';
type RuleOptions = [
  { multiline?: 'explicit' | 'ignore'; singleLine?: 'implicit' | 'ignore' }?,
];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/consistent-arrow-return-style.md';

// Bodies whose own brackets already show where they start and end.
const DELIMITED = new Set([
  'ArrayExpression',
  'ArrowFunctionExpression',
  'FunctionExpression',
  'JSXElement',
  'JSXFragment',
  'ObjectExpression',
  'TemplateLiteral',
]);

export const consistentArrowReturnStyle = createRule<RuleOptions, MessageIds>({
  name: 'consistent-arrow-return-style',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'A multiline arrow body uses a block, a one-line return does not',
    },
    messages: {
      explicit: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Multiline implicit return',
        description:
          'An arrow function returns a multiline expression without a block',
        severity: 'LOW',
        fix: 'Use a block body with `return`',
        documentationLink: DOCS,
      }),
      implicit: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Block around a one-line return',
        description: 'The arrow body only returns a one-line expression',
        severity: 'LOW',
        fix: 'Return the expression directly',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          multiline: { type: 'string', enum: ['explicit', 'ignore'] },
          singleLine: { type: 'string', enum: ['implicit', 'ignore'] },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      ArrowFunctionExpression(node: TSESTree.ArrowFunctionExpression) {
        const { body } = node;
        if (body.type === 'BlockStatement') {
          const [only] = body.body;
          if (
            (context.options[0]?.singleLine ?? 'implicit') === 'implicit' &&
            body.body.length === 1 &&
            only.type === 'ReturnStatement' &&
            only.argument &&
            only.loc.start.line === only.loc.end.line &&
            context.sourceCode.getCommentsInside(body).length === 0
          )
            context.report({ node, messageId: 'implicit' });
          return;
        }
        if (
          context.options[0]?.multiline === 'ignore' ||
          DELIMITED.has(body.type)
        )
          return;
        const arrow = context.sourceCode.getTokenBefore(
          body,
          (token) => token.value === '=>',
        ) as TSESTree.Token;
        const first = context.sourceCode.getTokenAfter(arrow) as TSESTree.Token;
        if (first.loc.start.line !== node.loc.end.line)
          context.report({ node, messageId: 'explicit' });
      },
    };
  },
});
