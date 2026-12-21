/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-always-zero-arithmetic
 * `x * 0`, `x & 0` and `0 / x` always give 0, so the other operand never
 * matters. That is a leftover from debugging or a typo for another digit.
 * Reported: `*` or `&` with a literal `0` on either side, and `/` with a
 * literal `0` on the left. `x / 0` is a different bug (Infinity) and is not
 * reported here.
 * Not reported: `x * 0 === 0` and its `!==`, `==`, `!=` forms (either side).
 * It is the finite-number test: `NaN * 0` and `Infinity * 0` are `NaN`, which
 * never equals `0`, so the product only compares equal to `0` for a finite `x`.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'alwaysZero';
type RuleOptions = [];

const isZero = (n: TSESTree.Node): boolean =>
  n.type === AST_NODE_TYPES.Literal && n.value === 0;

const EQUALITY = new Set(['===', '!==', '==', '!=']);

/** `x * 0 === 0`: the `x` is finite exactly when this holds. */
function isFiniteTest(node: TSESTree.BinaryExpression): boolean {
  const parent = node.parent;
  if (
    node.operator !== '*' ||
    parent.type !== AST_NODE_TYPES.BinaryExpression ||
    !EQUALITY.has(parent.operator)
  )
    return false;
  return isZero(parent.left === node ? parent.right : parent.left);
}

const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-always-zero-arithmetic.md';

export const noAlwaysZeroArithmetic = createRule<RuleOptions, MessageIds>({
  name: 'no-always-zero-arithmetic',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: DOC,
      description:
        'Disallow `x * 0`, `x & 0` and `0 / x`, which are always zero whatever `x` is',
    },
    messages: {
      alwaysZero: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Always-zero arithmetic',
        description:
          'This `{{op}}` with a literal 0 is 0 (or -0/NaN) whatever the other operand is',
        severity: 'MEDIUM',
        fix: 'Write `0` if that is meant, or fix the operand',
        documentationLink: DOC,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      BinaryExpression(node: TSESTree.BinaryExpression) {
        const { operator: op, left, right } = node;
        const hit =
          op === '*' || op === '&'
            ? isZero(left) || isZero(right)
            : op === '/' && isZero(left);
        if (hit && !isFiniteTest(node))
          context.report({ node, messageId: 'alwaysZero', data: { op } });
      },
    };
  },
});
