/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unthrown-error
 * An error constructed as a statement and never thrown: `new Error('bad')`
 * with no `throw` in front. The line reads as a failure path and does nothing;
 * execution carries on past the condition it was meant to stop.
 *
 * Reported: an expression statement that is `new X(...)` where `X` (or the
 * last property of `a.X`) is `Error` or ends in `Error` or `Exception`.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'unthrownError' | 'addThrow';
type RuleOptions = [];

// Decides by callee name, as sonarjs does: without types, the `Error`/`Exception`
// suffix is the only signal that `new X()` builds an error. Deliberate trade-off.
const ERROR_NAME = /(?:Error|Exception)$/;

function calleeName(callee: TSESTree.Expression): string | undefined {
  if (callee.type === AST_NODE_TYPES.Identifier) return callee.name;
  if (callee.type === AST_NODE_TYPES.MemberExpression) {
    return propertyName(callee) ?? undefined;
  }
  return undefined;
}

export const noUnthrownError = createRule<RuleOptions, MessageIds>({
  name: 'no-unthrown-error',
  meta: {
    interop: {
      runtimes: ['eslint', 'oxlint'],
    },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-unthrown-error.md',
      description: 'Disallow constructing an error without throwing it',
    },
    hasSuggestions: true,
    messages: {
      unthrownError: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unthrown error',
        description:
          '`new {{name}}(...)` is built and discarded; nothing stops execution here',
        severity: 'HIGH',
        fix: 'Add `throw` in front of it, or return or pass the error on',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-unthrown-error.md',
      }),
      addThrow: 'Throw the error',
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      ExpressionStatement(node: TSESTree.ExpressionStatement) {
        const expr = node.expression;
        if (expr.type !== AST_NODE_TYPES.NewExpression) return;
        const name = calleeName(expr.callee);
        if (!name || !ERROR_NAME.test(name)) return;
        context.report({
          node: expr,
          messageId: 'unthrownError',
          data: { name },
          suggest: [
            {
              messageId: 'addThrow',
              fix: (fixer) => fixer.insertTextBefore(node, 'throw '),
            },
          ],
        });
      },
    };
  },
});
