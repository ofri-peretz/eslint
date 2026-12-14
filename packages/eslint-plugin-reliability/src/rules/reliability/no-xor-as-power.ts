/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-xor-as-power
 * `2 ^ 8` is bitwise XOR (10), not 2 to the 8th (256). Reported: `^` with a
 * plain decimal integer literal on both sides. Hex, binary and octal literals
 * and any non-literal operand read as deliberate bit work and are left alone.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'xorAsPower' | 'useExponent';
type RuleOptions = [];

const isDecimalInteger = (node: TSESTree.Node): boolean =>
  node.type === AST_NODE_TYPES.Literal &&
  typeof node.value === 'number' &&
  /^(?:0|[1-9][\d_]*)$/.test(node.raw);

export const noXorAsPower = createRule<RuleOptions, MessageIds>({
  name: 'no-xor-as-power',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    hasSuggestions: true,
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-xor-as-power.md',
      description:
        'Disallow `^` between two decimal integer literals, where `**` was meant',
    },
    messages: {
      xorAsPower: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'XOR used as power',
        description:
          '`{{left}} ^ {{right}}` is bitwise XOR, not {{left}} to the power of {{right}}',
        severity: 'HIGH',
        fix: 'Use `**` for exponentiation',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-xor-as-power.md',
      }),
      useExponent: 'Replace `^` with `**`',
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      BinaryExpression(node: TSESTree.BinaryExpression) {
        if (
          node.operator !== '^' ||
          !isDecimalInteger(node.left) ||
          !isDecimalInteger(node.right)
        )
          return;
        const op = context.sourceCode.getTokenAfter(
          node.left,
          (t) => t.value === '^',
        )!;
        context.report({
          node,
          loc: op.loc,
          messageId: 'xorAsPower',
          data: {
            left: (node.left as TSESTree.Literal).raw,
            right: (node.right as TSESTree.Literal).raw,
          },
          suggest: [
            {
              messageId: 'useExponent',
              fix: (fixer) => fixer.replaceText(op, '**'),
            },
          ],
        });
      },
    };
  },
});
