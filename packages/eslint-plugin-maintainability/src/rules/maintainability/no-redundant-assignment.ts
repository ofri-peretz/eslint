/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-redundant-assignment
 * Assigning a variable the same simple value it already holds, with nothing in
 * between that could change it, is a leftover. Straight-line code in one
 * statement list only: branches, loops and calls are not analysed.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'redundantAssignment';
type RuleOptions = [];

type Simple = { name: string; key: string; refs?: string };

/** `x = v` (or `let x = v`) where v is a primitive literal or a plain identifier. */
function parseAssign(stmt: TSESTree.Statement): Simple | null {
  let id: TSESTree.Node | undefined;
  let value: TSESTree.Node | null | undefined;
  if (
    stmt.type === AST_NODE_TYPES.ExpressionStatement &&
    stmt.expression.type === AST_NODE_TYPES.AssignmentExpression &&
    stmt.expression.operator === '='
  ) {
    id = stmt.expression.left;
    value = stmt.expression.right;
  } else if (
    stmt.type === AST_NODE_TYPES.VariableDeclaration &&
    stmt.declarations.length === 1
  ) {
    id = stmt.declarations[0].id;
    value = stmt.declarations[0].init;
  }
  if (id?.type !== AST_NODE_TYPES.Identifier || !value) return null;
  if (
    value.type === AST_NODE_TYPES.Literal &&
    !('regex' in value) &&
    !('bigint' in value)
  )
    return {
      name: id.name,
      key: `L${typeof value.value}:${String(value.value)}`,
    };
  if (value.type === AST_NODE_TYPES.Identifier && value.name !== id.name)
    return { name: id.name, key: `I:${value.name}`, refs: value.name };
  return null;
}

export const noRedundantAssignment = createRule<RuleOptions, MessageIds>({
  name: 'no-redundant-assignment',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-redundant-assignment.md',
      description:
        'Disallow assigning a variable the value it already holds in straight-line code',
    },
    messages: {
      redundantAssignment: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Redundant assignment',
        description: '"{{name}}" already holds this value',
        severity: 'LOW',
        fix: 'Remove the repeated assignment, or assign the value you meant',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-redundant-assignment.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    function check(body: TSESTree.Node[]) {
      // name -> key of the value it holds right now
      const held = new Map<string, string>();
      for (const stmt of body) {
        const a = parseAssign(stmt as TSESTree.Statement);
        if (!a) {
          // Anything else may write or read-modify any variable: forget it all.
          held.clear();
          continue;
        }
        if (held.get(a.name) === a.key) {
          context.report({
            node: stmt,
            messageId: 'redundantAssignment',
            data: { name: a.name },
          });
        }
        // Writing `a.name` invalidates any held value that was copied from it.
        for (const [n, k] of held) if (k === `I:${a.name}`) held.delete(n);
        held.set(a.name, a.key);
      }
    }
    return {
      Program: (n: TSESTree.Program) => check(n.body),
      BlockStatement: (n: TSESTree.BlockStatement) => check(n.body),
    };
  },
});
