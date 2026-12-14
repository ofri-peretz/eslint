/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-negated-equality-operand
 * `!a === b` reads as "a is not b" but `!` binds tighter than `===`, so it
 * compares the boolean `!a` with `b`. Reported: an equality comparison
 * (`===`, `!==`, `==`, `!=`) whose left operand is an unparenthesised `!x`.
 * Not reported: `!!x` (a deliberate boolean cast), `(!a) === b` (the
 * parentheses say the boolean is meant), or `!` on the right side. `!a === !b` (both sides
 * negated) is the boolean XOR/XNOR idiom and is not reported either.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'negatedOperand' | 'flipOperator';
type RuleOptions = [];

const FLIP: Record<string, string> = {
  '===': '!==',
  '!==': '===',
  '==': '!=',
  '!=': '==',
};

const isNot = (n: TSESTree.Node): n is TSESTree.UnaryExpression =>
  n.type === AST_NODE_TYPES.UnaryExpression && n.operator === '!';

const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-negated-equality-operand.md';

export const noNegatedEqualityOperand = createRule<RuleOptions, MessageIds>({
  name: 'no-negated-equality-operand',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    hasSuggestions: true,
    docs: {
      url: DOC,
      description:
        'Disallow `!a === b`, which compares the negated `a` instead of negating the comparison',
    },
    messages: {
      negatedOperand: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Negated equality operand',
        description:
          '`!` applies to the left operand only, so this compares a boolean with the right side',
        severity: 'HIGH',
        fix: 'Use `{{flipped}}` without the `!`, or wrap `(!x)` if the boolean is meant',
        documentationLink: DOC,
      }),
      flipOperator: 'Drop the `!` and use `{{flipped}}`',
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      BinaryExpression(node: TSESTree.BinaryExpression) {
        const flipped = FLIP[node.operator];
        const left = node.left;
        if (!flipped || !isNot(left) || isNot(left.argument)) return;
        // `!a === !b` is the boolean XOR idiom: both sides are negated.
        if (isNot(node.right)) return;
        const { sourceCode } = context;
        const bang = sourceCode.getFirstToken(node)!;
        // `(!a) === b`: the first token is `(`, not the `!` of the operand.
        if (bang.range[0] !== left.range[0]) return;
        const op = sourceCode.getTokenAfter(
          left,
          (t) => t.value === node.operator,
        )!;
        const afterBang = sourceCode.getTokenAfter(bang)!;
        // Dropping `!` at the start of a statement could join `(x)` onto the
        // previous line as a call, so no suggestion there.
        const statementStart =
          node.parent.type === AST_NODE_TYPES.ExpressionStatement &&
          /^[([`]/.test(afterBang.value);
        context.report({
          node: bang,
          messageId: 'negatedOperand',
          data: { flipped },
          suggest: statementStart
            ? []
            : [
                {
                  messageId: 'flipOperator',
                  data: { flipped },
                  fix: (fixer) => [
                    fixer.remove(bang),
                    fixer.replaceText(op, flipped),
                  ],
                },
              ],
        });
      },
    };
  },
});
