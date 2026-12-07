/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: prefer-direct-boolean-return
 * `if (c) return true; return false;` (or with an `else`) is `return c`,
 * or `return !c` for the inverted pair. Wrap in `Boolean(c)` when `c` is
 * not already a boolean.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'directBooleanReturn';
type RuleOptions = [];

/** true/false when `statement` is exactly `return true|false`, else null. */
const returnedBoolean = (
  statement: TSESTree.Statement | null | undefined,
): boolean | null => {
  const inner =
    statement?.type === AST_NODE_TYPES.BlockStatement &&
    statement.body.length === 1
      ? statement.body[0]
      : statement;
  if (inner?.type !== AST_NODE_TYPES.ReturnStatement) return null;
  const value = inner.argument;
  return value?.type === AST_NODE_TYPES.Literal &&
    typeof value.value === 'boolean'
    ? value.value
    : null;
};

/** The statement right after `node` in its block or `case`, if any. */
const nextStatement = (node: TSESTree.IfStatement) => {
  const parent = node.parent;
  const body =
    parent.type === AST_NODE_TYPES.BlockStatement ||
    parent.type === AST_NODE_TYPES.Program
      ? (parent.body as TSESTree.Statement[])
      : parent.type === AST_NODE_TYPES.SwitchCase
        ? parent.consequent
        : null;
  return body?.[body.indexOf(node) + 1] ?? null;
};

export const preferDirectBooleanReturn = createRule<RuleOptions, MessageIds>({
  name: 'prefer-direct-boolean-return',
  meta: {
    interop: {
      runtimes: ['eslint', 'oxlint'],
    },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/prefer-direct-boolean-return.md',
      description:
        'Prefer returning a condition over an if that returns true in one branch and false in the other',
    },
    messages: {
      directBooleanReturn: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Boolean returned through an if',
        description:
          'Both branches return a boolean literal, so the if only restates its condition',
        severity: 'LOW',
        fix: 'Return the condition: return {{negate}}(condition)',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/prefer-direct-boolean-return.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      IfStatement(node: TSESTree.IfStatement) {
        const then = returnedBoolean(node.consequent);
        if (then === null) return;
        // `else if` chains carry more than one condition; leave them.
        if (node.alternate?.type === AST_NODE_TYPES.IfStatement) return;
        // The last link of an `else if` chain is still part of the chain.
        if (
          node.parent.type === AST_NODE_TYPES.IfStatement &&
          node.parent.alternate === node
        )
          return;
        const otherwise = returnedBoolean(
          node.alternate ?? nextStatement(node),
        );
        if (otherwise === null || otherwise === then) return;
        context.report({
          node,
          messageId: 'directBooleanReturn',
          data: { negate: then ? '' : '!' },
        });
      },
    };
  },
});
