import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'null';
type RuleOptions = [
  { checkArguments?: boolean; checkStrictEquality?: boolean }?,
];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-null.md';

const NEEDS_NULL = new Set([
  'Object.create',
  'Object.setPrototypeOf',
  'useRef',
  'React.useRef',
  'createContext',
  'React.createContext',
]);

export const noNull = createRule<RuleOptions, MessageIds>({
  name: 'no-null',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: { url: DOCS, description: 'undefined is used instead of null' },
    messages: {
      null: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'null literal',
        description: 'null literal',
        severity: 'LOW',
        fix: 'Use `undefined`',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          checkArguments: { type: 'boolean' },
          checkStrictEquality: { type: 'boolean' },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      'Literal[raw="null"]'(node: TSESTree.Literal) {
        const { checkArguments = true, checkStrictEquality = false } =
          context.options[0] ?? {};
        const { parent } = node;
        if (
          parent.type === 'BinaryExpression' &&
          (parent.operator === '==' ||
            parent.operator === '!=' ||
            (!checkStrictEquality &&
              (parent.operator === '===' || parent.operator === '!==')))
        )
          return;
        if (
          parent.type === 'CallExpression' ||
          parent.type === 'NewExpression'
        ) {
          const callee = context.sourceCode.getText(parent.callee);
          // These APIs give null a meaning undefined does not have.
          if (!checkArguments || NEEDS_NULL.has(callee)) return;
          if (callee.endsWith('.insertBefore')) return;
        }
        context.report({ node, messageId: 'null' });
      },
    };
  },
});
