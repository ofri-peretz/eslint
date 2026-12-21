/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-transposed-assignment-operator
 * `x =+ 1`, `x =- 1` and `x =! y` look like compound assignments, but JavaScript
 * has no `=+`, `=-` or `=!`. They parse as `x = +1`, `x = -1`, `x = !y`: the
 * value is replaced instead of updated.
 *
 * Reported: an `=` (in an assignment or a variable initialiser) immediately
 * followed by a unary `+`, `-` or `!` with no space between them, when there
 * is whitespace before the `=`. `x=-1` (no spaces at all) is left alone: it is
 * a compact style, not a transposed operator.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'noTransposedAssignmentOperator' | 'useCompound' | 'separate';
type RuleOptions = [];

const UNARY = new Set(['+', '-', '!']);

export const noTransposedAssignmentOperator = createRule<
  RuleOptions,
  MessageIds
>({
  name: 'no-transposed-assignment-operator',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-transposed-assignment-operator.md',
      description:
        'Disallow `=+`, `=-` and `=!`, transposed compound operators that assign instead of update',
    },
    hasSuggestions: true,
    messages: {
      noTransposedAssignmentOperator: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Non-existent operator',
        description:
          '`={{op}}` is not an operator; this assigns `{{op}}value` instead of updating',
        severity: 'HIGH',
        fix: 'Write `{{op}}=` to update, or `= {{op}}value` to assign',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-transposed-assignment-operator.md',
      }),
      useCompound: 'Use `{{op}}=`',
      separate: 'Keep the assignment: write `= {{op}}`',
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    function check(
      equalsBefore: TSESTree.Node,
      value: TSESTree.Expression | null,
      compoundAllowed: boolean,
      isDeclarator = false,
    ) {
      if (
        value?.type !== AST_NODE_TYPES.UnaryExpression ||
        !UNARY.has(value.operator)
      ) {
        return;
      }
      const sourceCode = context.sourceCode;
      const eq = sourceCode.getTokenAfter(equalsBefore, (t) => t.value === '=');
      const opToken = sourceCode.getFirstToken(value);
      if (!eq || !opToken || eq.range[1] !== opToken.range[0]) return;
      const before = sourceCode.getTokenBefore(eq);
      if (!before || before.range[1] === eq.range[0]) return;
      // `var x =-(a)`: a declarator has no compound form, so the only way this
      // is a typo is a spaced operand (`let total =- 5`, a mistyped `-=`). With
      // the operand glued to the operator the unary is deliberate.
      if (isDeclarator) {
        const operand = sourceCode.getTokenAfter(opToken, {
          includeComments: true,
        });
        if (operand && operand.range[0] === opToken.range[1]) return;
      }
      const op = value.operator;
      const suggest: TSESLint.ReportSuggestionArray<MessageIds> = [
        {
          messageId: 'separate',
          data: { op },
          fix: (fixer) => fixer.insertTextAfter(eq, ' '),
        },
      ];
      if (compoundAllowed && op !== '!') {
        suggest.unshift({
          messageId: 'useCompound',
          data: { op },
          fix: (fixer) =>
            fixer.replaceTextRange([eq.range[0], opToken.range[1]], `${op}=`),
        });
      }
      context.report({
        loc: { start: eq.loc.start, end: opToken.loc.end },
        messageId: 'noTransposedAssignmentOperator',
        data: { op },
        suggest,
      });
    }
    return {
      AssignmentExpression(node: TSESTree.AssignmentExpression) {
        if (node.operator === '=') check(node.left, node.right, true);
      },
      VariableDeclarator(node: TSESTree.VariableDeclarator) {
        check(node.id, node.init, false, true);
      },
    };
  },
});
