/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-accidental-bitwise-operator
 * `obj & obj.prop` and `options | {}` are a logical operator missing one
 * character: the bitwise form coerces both sides to 32-bit integers, so the
 * guard returns `0` and the fallback returns a number instead of an object.
 * Reported: `a & a.b` or `a & a[key]` (a short-circuit guard spelled with `&`), and `|` / `|=`
 * whose right side can never be a number (an object, array, class, function,
 * string, template or boolean literal).
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  staticString,
} from '@interlace/eslint-devkit';

type MessageIds = 'accidentalBitwise';
type RuleOptions = [];

const LOGICAL: Record<string, string> = { '&': '&&', '|': '||', '|=': '||=' };

/** A right operand that is never a number, so `|` on it cannot be arithmetic. */
function isNonNumeric(n: TSESTree.Node): boolean {
  switch (n.type) {
    case AST_NODE_TYPES.ObjectExpression:
    case AST_NODE_TYPES.ArrayExpression:
    case AST_NODE_TYPES.ClassExpression:
    case AST_NODE_TYPES.TemplateLiteral:
    case AST_NODE_TYPES.ArrowFunctionExpression:
    case AST_NODE_TYPES.FunctionExpression:
      return true;
    case AST_NODE_TYPES.Literal:
      // spelling: a boolean literal operand
      return staticString(n) !== null || typeof n.value === 'boolean';
    default:
      return false;
  }
}

export const noAccidentalBitwiseOperator = createRule<RuleOptions, MessageIds>({
  name: 'no-accidental-bitwise-operator',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-accidental-bitwise-operator.md',
      description:
        'Disallow a bitwise AND or OR where the operands show a logical operator was meant',
    },
    messages: {
      accidentalBitwise: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Bitwise operator used as logical',
        description:
          '`{{operator}}` converts both sides to 32-bit integers, `{{logical}}` was likely meant',
        severity: 'MEDIUM',
        fix: 'Replace `{{operator}}` with `{{logical}}`',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-accidental-bitwise-operator.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    function check(
      node: TSESTree.BinaryExpression | TSESTree.AssignmentExpression,
    ): void {
      const { operator, left, right } = node;
      const guard =
        operator === '&' &&
        left.type === AST_NODE_TYPES.Identifier &&
        right.type === AST_NODE_TYPES.MemberExpression &&
        right.object.type === AST_NODE_TYPES.Identifier &&
        right.object.name === left.name;
      const fallback =
        (operator === '|' || operator === '|=') && isNonNumeric(right);
      if (!guard && !fallback) return;
      const token = context.sourceCode.getTokenAfter(
        left,
        (t) => t.value === operator,
      )!;
      context.report({
        loc: token.loc,
        messageId: 'accidentalBitwise',
        data: { operator, logical: LOGICAL[operator] },
      });
    }
    return { BinaryExpression: check, AssignmentExpression: check };
  },
});
