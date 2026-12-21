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

type MessageIds = 'preferBigIntLiteral';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-bigint-literals.md';

const DECIMAL = /^(?:0|[1-9][\d_]*)$/;
const PREFIXED = /^0[xXoObB][\da-fA-F_]+$/;

/** The literal text a constant integer argument would take, or null. */
function bigintText(arg: TSESTree.Node): string | null {
  if (arg.type !== AST_NODE_TYPES.Literal) return null;
  if (typeof arg.value === 'number') {
    const raw = arg.raw;
    if (!Number.isSafeInteger(arg.value)) return null;
    return DECIMAL.test(raw) || PREFIXED.test(raw) ? raw : null;
  }
  if (typeof arg.value === 'string') {
    const value = arg.value;
    return /^(?:0|[1-9]\d*)$/.test(value) ||
      /^0[xXoObB][\da-fA-F]+$/.test(value)
      ? value
      : null;
  }
  return null;
}

export const preferBigintLiterals = createRule<RuleOptions, MessageIds>({
  name: 'prefer-bigint-literals',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Prefer a `123n` literal over `BigInt(123)` when the value is a constant integer',
    },
    messages: {
      preferBigIntLiteral: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'BigInt() of a constant',
        description:
          '`BigInt(123)` and `BigInt("123")` convert a constant at runtime; the `123n` literal is shorter and checked at parse time',
        severity: 'LOW',
        fix: 'Write the value as a bigint literal such as `123n`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        if (
          node.callee.type !== AST_NODE_TYPES.Identifier ||
          node.callee.name !== 'BigInt' ||
          node.optional ||
          node.arguments.length !== 1
        )
          return;
        const text = bigintText(node.arguments[0]!);
        if (text === null) return;
        context.report({
          node,
          messageId: 'preferBigIntLiteral',
          fix: (fixer) => fixer.replaceText(node, `${text}n`),
        });
      },
    };
  },
});
