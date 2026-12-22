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
 * Not reported: `0 * k` when the same block also has `n * k` (`n` not 0): the
 * first row of a written-out series, `buf[pos + 0 * 3]` or `0 * T1`.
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

/** `k` in `n * k`, when `n` is a number and `k` a name or a number. */
function seriesFactor({
  operator,
  left,
  right,
}: TSESTree.BinaryExpression): string | null {
  if (
    operator !== '*' ||
    left.type !== AST_NODE_TYPES.Literal ||
    typeof left.value !== 'number'
  )
    return null;
  if (right.type === AST_NODE_TYPES.Identifier) return right.name;
  return right.type === AST_NODE_TYPES.Literal ? String(right.value) : null;
}

/** The nearest block or the program: how far apart two rows of a series can be. */
function blockOf(node: TSESTree.Node): TSESTree.Node {
  let at = node;
  while (
    at.type !== AST_NODE_TYPES.Program &&
    at.type !== AST_NODE_TYPES.BlockStatement &&
    at.type !== AST_NODE_TYPES.StaticBlock
  )
    at = at.parent;
  return at;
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
    // `n * k` seen with a non-zero `n`, as `block → k`.
    const series = new WeakMap<TSESTree.Node, Set<string>>();
    // `0 * k` waits for the end of the file: its `n * k` usually comes after it.
    let zeroRows: [TSESTree.BinaryExpression, string][] = [];
    const report = (node: TSESTree.BinaryExpression) =>
      context.report({
        node,
        messageId: 'alwaysZero',
        data: { op: node.operator },
      });

    return {
      Program() {
        zeroRows = [];
      },
      BinaryExpression(node: TSESTree.BinaryExpression) {
        const { operator: op, left, right } = node;
        const factor = seriesFactor(node);
        if (factor !== null && !isZero(left)) {
          const block = blockOf(node);
          series.set(block, (series.get(block) ?? new Set()).add(factor));
        }
        const hit =
          op === '*' || op === '&'
            ? isZero(left) || isZero(right)
            : op === '/' && isZero(left);
        if (!hit || isFiniteTest(node)) return;
        if (factor !== null && isZero(left)) zeroRows.push([node, factor]);
        else report(node);
      },
      'Program:exit'() {
        for (const [node, factor] of zeroRows)
          if (!series.get(blockOf(node))?.has(factor)) report(node);
      },
    };
  },
});
