/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'preferMathTrunc' | 'useTrunc';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-math-trunc.md';
const NO_OP_OPERATORS = new Set(['|', '>>', '<<', '^']);

export const preferMathTrunc = createRule<RuleOptions, MessageIds>({
  name: 'prefer-math-trunc',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    hasSuggestions: true,
    docs: {
      url: DOCS,
      description:
        'Prefer `Math.trunc()` over bitwise tricks that truncate a number',
    },
    messages: {
      preferMathTrunc: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'bitwise truncation',
        description:
          '`x | 0`, `x >> 0`, `x << 0`, `x ^ 0` and `~~x` truncate through a 32-bit integer, which reads as an accident and wraps values beyond 2147483647',
        severity: 'LOW',
        fix: 'Use `Math.trunc(x)` when the full range is wanted',
        documentationLink: DOCS,
      }),
      useTrunc: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'use Math.trunc',
        description:
          '`Math.trunc` states the intent; it differs from the bitwise form outside the 32-bit range, and returns `-0` where the bitwise form returns `0` for values in (-1, 0)',
        severity: 'LOW',
        fix: 'Replace with `Math.trunc(x)`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const report = (node: TSESTree.Node, operand: TSESTree.Node) => {
      context.report({
        node,
        messageId: 'preferMathTrunc',
        suggest:
          operand.type === AST_NODE_TYPES.SequenceExpression
            ? []
            : [
                {
                  messageId: 'useTrunc',
                  fix: (fixer) =>
                    fixer.replaceText(
                      node,
                      `Math.trunc(${context.sourceCode.getText(operand)})`,
                    ),
                },
              ],
      });
    };
    return {
      BinaryExpression(node: TSESTree.BinaryExpression) {
        const right = node.right;
        if (
          !NO_OP_OPERATORS.has(node.operator) ||
          right.type !== AST_NODE_TYPES.Literal ||
          right.value !== 0 ||
          typeof right.value !== 'number' ||
          node.left.type === AST_NODE_TYPES.PrivateIdentifier
        )
          return;
        report(node, node.left);
      },
      UnaryExpression(node: TSESTree.UnaryExpression) {
        const inner = node.argument;
        if (
          node.operator !== '~' ||
          inner.type !== AST_NODE_TYPES.UnaryExpression ||
          inner.operator !== '~'
        )
          return;
        report(node, inner.argument);
      },
    };
  },
});
