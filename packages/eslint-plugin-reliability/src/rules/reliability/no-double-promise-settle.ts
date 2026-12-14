/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-double-promise-settle
 * A promise settles once. In `new Promise((resolve, reject) => { ... })`, a
 * second `resolve()` or `reject()` on a path where one was already called and
 * did not return is silently ignored, which hides the real outcome. Reported:
 * a resolver call reached after another resolver call on the same straight
 * path, through `if` branches that fall through. Loops, `try` and `switch`
 * are not followed.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  isGlobalReference,
  MessageIcons,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';

type MessageIds = 'doubleSettle';
type RuleOptions = [];

interface Flow {
  /** Some fall-through path has already called a resolver. */
  settled: boolean;
  /** Every path leaves the executor (return or throw). */
  exits: boolean;
}

type Fn =
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression;

export const noDoublePromiseSettle = createRule<RuleOptions, MessageIds>({
  name: 'no-double-promise-settle',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-double-promise-settle.md',
      description:
        'Disallow calling a promise resolver again after it was already called',
    },
    messages: {
      doubleSettle: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Promise settled twice',
        description:
          '`{{name}}()` runs after the promise may already be settled, so this call is ignored',
        severity: 'MEDIUM',
        fix: 'Return after the first settle, or put the calls in an if / else',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-double-promise-settle.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** The resolver variables of the executor that are never reassigned. */
    function resolvers(fn: Fn): Set<TSESLint.Scope.Variable> {
      const found = new Set<TSESLint.Scope.Variable>();
      for (const param of fn.params.slice(0, 2)) {
        if (param.type !== AST_NODE_TYPES.Identifier) continue;
        const variable = context.sourceCode
          .getDeclaredVariables(fn)
          .find((v) => v.name === param.name);
        if (variable && !variable.references.some((r) => r.isWrite()))
          found.add(variable);
      }
      return found;
    }

    function check(fn: Fn) {
      if (fn.generator || fn.body.type !== AST_NODE_TYPES.BlockStatement)
        return;
      const vars = resolvers(fn);
      if (vars.size === 0) return;

      /** The resolver a call expression invokes, or undefined. */
      function resolverCall(
        node: TSESTree.Node | null,
      ): { call: TSESTree.CallExpression; name: string } | undefined {
        if (!node) return undefined;
        const e = unwrapTypeSyntax(node);
        if (
          e.type !== AST_NODE_TYPES.CallExpression ||
          e.callee.type !== AST_NODE_TYPES.Identifier
        )
          return undefined;
        const callee = e.callee;
        const hit = [...vars].some((v) =>
          v.references.some((r) => r.identifier === callee),
        );
        return hit ? { call: e, name: callee.name } : undefined;
      }

      function reportCall(
        hit: { call: TSESTree.CallExpression; name: string } | undefined,
        settled: boolean,
      ) {
        if (hit && settled)
          context.report({
            node: hit.call,
            messageId: 'doubleSettle',
            data: { name: hit.name },
          });
      }

      function scan(stmt: TSESTree.Statement, settledIn: boolean): Flow {
        switch (stmt.type) {
          case AST_NODE_TYPES.ExpressionStatement: {
            const hit = resolverCall(stmt.expression);
            reportCall(hit, settledIn);
            return { settled: settledIn || hit !== undefined, exits: false };
          }
          case AST_NODE_TYPES.ReturnStatement:
            reportCall(resolverCall(stmt.argument), settledIn);
            return { settled: settledIn, exits: true };
          case AST_NODE_TYPES.ThrowStatement:
            return { settled: settledIn, exits: true };
          case AST_NODE_TYPES.BlockStatement:
            return scanList(stmt.body, settledIn);
          case AST_NODE_TYPES.IfStatement: {
            const a = scan(stmt.consequent, settledIn);
            const b = stmt.alternate
              ? scan(stmt.alternate, settledIn)
              : { settled: settledIn, exits: false };
            return {
              exits: a.exits && b.exits,
              settled: (!a.exits && a.settled) || (!b.exits && b.settled),
            };
          }
          default:
            return { settled: settledIn, exits: false };
        }
      }

      function scanList(list: TSESTree.Statement[], settledIn: boolean): Flow {
        let settled = settledIn;
        for (const stmt of list) {
          const flow = scan(stmt, settled);
          if (flow.exits) return flow;
          settled = flow.settled;
        }
        return { settled, exits: false };
      }

      scanList(fn.body.body, false);
    }

    return {
      NewExpression(node: TSESTree.NewExpression) {
        const executor =
          node.arguments[0] && unwrapTypeSyntax(node.arguments[0]);
        if (
          node.arguments.length !== 1 ||
          node.callee.type !== AST_NODE_TYPES.Identifier ||
          node.callee.name !== 'Promise' ||
          !isGlobalReference(node.callee, context.sourceCode) ||
          (executor?.type !== AST_NODE_TYPES.ArrowFunctionExpression &&
            executor?.type !== AST_NODE_TYPES.FunctionExpression)
        )
          return;
        check(executor);
      },
    };
  },
});
