import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  staticString,
} from '@interlace/eslint-devkit';

type MessageIds = 'inconsistentEmpty';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/consistent-empty-array-spread.md';

const isArrayLiteral = (n: TSESTree.Node) =>
  n.type === AST_NODE_TYPES.ArrayExpression;
const isEmptyArray = (n: TSESTree.Node) =>
  n.type === AST_NODE_TYPES.ArrayExpression && n.elements.length === 0;
const isString = (n: TSESTree.Node) => staticString(n) !== null;
const isEmptyString = (n: TSESTree.Node) => staticString(n) === '';

export const consistentEmptyArraySpread = createRule<RuleOptions, MessageIds>({
  name: 'consistent-empty-array-spread',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Prefer one type on both sides of a ternary spread into an array literal',
    },
    messages: {
      inconsistentEmpty: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Mixed array and string spread',
        description:
          'Use an empty {{replacement}} here: the {{position}} branch is {{other}}',
        severity: 'LOW',
        fix: 'Replace this branch with {{code}}',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const cases = [
      {
        one: isEmptyString,
        other: isArrayLiteral,
        replacement: 'array',
        other_: 'an array',
        code: '[]',
      },
      {
        one: isEmptyArray,
        other: isString,
        replacement: 'string',
        other_: 'a string',
        code: "''",
      },
    ];
    return {
      ArrayExpression(node: TSESTree.ArrayExpression) {
        for (const el of node.elements) {
          if (
            el?.type !== AST_NODE_TYPES.SpreadElement ||
            el.argument.type !== AST_NODE_TYPES.ConditionalExpression
          )
            continue;
          const { consequent, alternate } = el.argument;
          for (const c of cases) {
            for (const [problem, other, position] of [
              [consequent, alternate, 'alternate'],
              [alternate, consequent, 'consequent'],
            ] as const) {
              if (!c.one(problem) || !c.other(other)) continue;
              context.report({
                node: problem,
                messageId: 'inconsistentEmpty',
                data: {
                  replacement: c.replacement,
                  position,
                  other: c.other_,
                  code: c.code,
                },
                fix:
                  context.sourceCode.getCommentsInside(problem).length > 0
                    ? null
                    : (fixer) => fixer.replaceText(problem, c.code),
              });
              return;
            }
          }
        }
      },
    };
  },
});
