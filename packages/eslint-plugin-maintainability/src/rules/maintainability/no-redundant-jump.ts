/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-redundant-jump
 * A bare `return;` as the last thing a function does, or a bare `continue;`
 * as the last thing a loop body does, jumps to where control was going anyway.
 * "Last" follows the tail through blocks and through both arms of an `if`.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'redundantJump';
type RuleOptions = [];

const FUNCTIONS = new Set<string>([
  AST_NODE_TYPES.FunctionDeclaration,
  AST_NODE_TYPES.FunctionExpression,
  AST_NODE_TYPES.ArrowFunctionExpression,
]);
const LOOPS = new Set<string>([
  AST_NODE_TYPES.ForStatement,
  AST_NODE_TYPES.ForInStatement,
  AST_NODE_TYPES.ForOfStatement,
  AST_NODE_TYPES.WhileStatement,
  AST_NODE_TYPES.DoWhileStatement,
]);

/**
 * The node whose end `statement` falls through to: the function or loop it
 * closes, or null when anything runs after it.
 */
const closes = (statement: TSESTree.Node): TSESTree.Node | null => {
  let node = statement;
  for (;;) {
    // The walk stops at the first non-block, non-if parent, so it never climbs past Program.
    const parent = node.parent as TSESTree.Node;
    if (parent.type === AST_NODE_TYPES.BlockStatement) {
      if (parent.body.at(-1) !== node) return null;
    } else if (
      parent.type !== AST_NODE_TYPES.IfStatement ||
      parent.test === node
    ) {
      // A loop body without braces: `for (...) continue;`.
      return LOOPS.has(parent.type) ? parent : null;
    }
    if (parent.type === AST_NODE_TYPES.BlockStatement) {
      if (FUNCTIONS.has(parent.parent.type) || LOOPS.has(parent.parent.type))
        return parent.parent;
    }
    node = parent;
  }
};

export const noRedundantJump = createRule<RuleOptions, MessageIds>({
  name: 'no-redundant-jump',
  meta: {
    interop: {
      runtimes: ['eslint', 'oxlint'],
    },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-redundant-jump.md',
      description:
        'Disallow a bare return or continue that is the last thing its function or loop does',
    },
    messages: {
      redundantJump: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Redundant {{keyword}}',
        description:
          'This {{keyword}} is the last statement before control leaves the {{scope}} anyway',
        severity: 'LOW',
        fix: 'Delete the {{keyword}} statement',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-redundant-jump.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      ReturnStatement(node: TSESTree.ReturnStatement) {
        if (node.argument) return;
        const target = closes(node);
        if (target && FUNCTIONS.has(target.type))
          context.report({
            node,
            messageId: 'redundantJump',
            data: { keyword: 'return', scope: 'function' },
          });
      },
      ContinueStatement(node: TSESTree.ContinueStatement) {
        if (node.label) return;
        const target = closes(node);
        if (target && LOOPS.has(target.type))
          context.report({
            node,
            messageId: 'redundantJump',
            data: { keyword: 'continue', scope: 'loop body' },
          });
      },
    };
  },
});
