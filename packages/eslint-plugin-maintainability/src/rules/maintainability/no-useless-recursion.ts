/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-useless-recursion
 * `function f(n) { … return f(n - 1); }` calls itself in tail position, which
 * a loop expresses without growing the call stack.
 *
 * Only named function declarations and named function expressions are checked,
 * and the callee must resolve to that function's own binding (a shadowing
 * parameter or inner variable with the same name is not it). Generators,
 * returns inside `try` (the loop would change which `finally` runs) and
 * returns after a `using` declaration (the call runs before disposal) are not
 * reported. Report-only: turning the call into a loop rewrites the parameters.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';

type MessageIds = 'uselessRecursion';
type RuleOptions = [];

/** `using` and `await using` are the declaration kinds that dispose later. */
const ORDINARY_KINDS = new Set<string>(['var', 'let', 'const']);

/** The parent of a node that is not the Program. */
function up(node: TSESTree.Node): TSESTree.Node {
  return node.parent as TSESTree.Node;
}

function isUsingDeclaration(node: TSESTree.Node | null): boolean {
  return (
    node?.type === AST_NODE_TYPES.VariableDeclaration &&
    !ORDINARY_KINDS.has(node.kind)
  );
}

/** A `using` declaration earlier in an enclosing block or in a loop header. */
function followsUsing(start: TSESTree.Node, fn: TSESTree.Node): boolean {
  for (let node: TSESTree.Node = start; node !== fn; node = up(node)) {
    if (
      (node.type === AST_NODE_TYPES.ForStatement &&
        isUsingDeclaration(node.init)) ||
      (node.type === AST_NODE_TYPES.ForOfStatement &&
        isUsingDeclaration(node.left))
    )
      return true;
    const parent = up(node);
    if (
      parent.type === AST_NODE_TYPES.BlockStatement &&
      parent.body
        .slice(0, parent.body.indexOf(node as TSESTree.Statement))
        .some(isUsingDeclaration)
    )
      return true;
  }
  return false;
}

function insideTry(start: TSESTree.Node, fn: TSESTree.Node): boolean {
  for (let node: TSESTree.Node = start; node !== fn; node = up(node))
    if (node.type === AST_NODE_TYPES.TryStatement) return true;
  return false;
}

export const noUselessRecursion = createRule<RuleOptions, MessageIds>({
  name: 'no-useless-recursion',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-recursion.md',
      description:
        'Disallow a function that returns a call to itself, which a loop expresses without stack growth',
    },
    messages: {
      uselessRecursion: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Tail-recursive call',
        description:
          'This function returns a call to itself; use a loop instead of growing the call stack',
        severity: 'LOW',
        fix: 'Reassign the parameters and loop',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-recursion.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      ReturnStatement(node: TSESTree.ReturnStatement) {
        const call = node.argument && unwrapTypeSyntax(node.argument);
        if (
          call?.type !== AST_NODE_TYPES.CallExpression ||
          call.callee.type !== AST_NODE_TYPES.Identifier
        )
          return;

        // A top-level return (CommonJS) has no function around it.
        let fn: TSESTree.Node | undefined = node;
        while (
          fn &&
          fn.type !== AST_NODE_TYPES.FunctionDeclaration &&
          fn.type !== AST_NODE_TYPES.FunctionExpression &&
          fn.type !== AST_NODE_TYPES.ArrowFunctionExpression
        )
          fn = fn.parent;
        if (
          !fn ||
          fn.type === AST_NODE_TYPES.ArrowFunctionExpression ||
          !fn.id ||
          fn.generator ||
          insideTry(node, fn) ||
          followsUsing(node, fn)
        )
          return;

        const { callee } = call;
        const { id } = fn;
        const variable = variableOf(callee, context.sourceCode);
        if (variable?.defs.some((definition) => definition.name === id))
          context.report({ node: callee, messageId: 'uselessRecursion' });
      },
    };
  },
});
