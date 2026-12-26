import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'before' | 'after';
type RuleOptions = [{ allowAlignment?: boolean }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/comma-spacing.md';

// A trailing comma, the next array hole, or the `<T,>` of a TSX generic.
const NO_SPACE_NEEDED = new Set([',', ')', ']', '}', '>']);

export const commaSpacing = createRule<RuleOptions, MessageIds>({
  name: 'comma-spacing',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'layout',
    fixable: 'whitespace',
    docs: {
      url: DOCS,
      description: 'No space before a comma and one space after it',
    },
    messages: {
      before: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Space before a comma',
        description: 'Whitespace precedes a comma',
        severity: 'LOW',
        fix: 'Remove the whitespace',
        documentationLink: DOCS,
      }),
      after: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Spacing after a comma',
        description: 'A comma is not followed by exactly one space',
        severity: 'LOW',
        fix: 'Put one space after the comma',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: { allowAlignment: { type: 'boolean' } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      'Program:exit'(program: TSESTree.Program) {
        const tokens = context.sourceCode.getTokens(program, {
          includeComments: true,
        });
        const align = context.options[0]?.allowAlignment ?? false;
        const check = (
          comma: TSESTree.Token,
          range: [number, number],
          expected: string,
          messageId: MessageIds,
        ) => {
          const gap = context.sourceCode.text.slice(...range);
          if (gap === expected || /[\n\r\u2028\u2029]/.test(gap)) return;
          if (align && expected === ' ' && /^ +$/.test(gap)) return;
          context.report({
            loc: comma.loc,
            messageId,
            fix: (fixer) => fixer.replaceTextRange(range, expected),
          });
        };
        tokens.forEach((token, i) => {
          if (token.type !== 'Punctuator' || token.value !== ',') return;
          const previous = tokens[i - 1];
          const next = tokens[i + 1];
          // Array holes: `[, a]` and `[a, , b]`.
          if (previous.value !== ',' && previous.value !== '[')
            check(token, [previous.range[1], token.range[0]], '', 'before');
          if (!NO_SPACE_NEEDED.has(next.value))
            check(token, [token.range[1], next.range[0]], ' ', 'after');
        });
      },
    };
  },
});
