/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: require-then-return
 * A `.then()` callback with a block body that can finish without a `return` or
 * a `throw` hands `undefined` to the next link of the chain, so the chain
 * reads like it passes a value on and does not. Reported: an inline function
 * (block body) passed as the first argument of `.then()` that has a path
 * reaching the end of the body.
 *
 * "Reaches the end" is decided from the statements: `return`, `throw`,
 * `process.exit()` and `process.abort()` end a path, an `if` ends one only when
 * both branches do, a loop without a condition ends one unless it can `break`.
 * The last callback of a chain that assigns to `globalThis` is the one
 * sanctioned side-effect callback and is not reported.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'thenShouldReturn';
type RuleOptions = [];

type Fn = TSESTree.FunctionExpression | TSESTree.ArrowFunctionExpression;
type Visitor = TSESLint.SourceCode['visitorKeys'];

const isThenCall = (n: TSESTree.Node): n is TSESTree.CallExpression =>
  isMemberCall(n, 'then');

const isMemberCall = (n: TSESTree.Node, name: string): boolean =>
  n.type === AST_NODE_TYPES.CallExpression &&
  n.callee.type === AST_NODE_TYPES.MemberExpression &&
  propertyName(n.callee) === name;

const isProcessExit = (s: TSESTree.Statement): boolean =>
  s.type === AST_NODE_TYPES.ExpressionStatement &&
  s.expression.type === AST_NODE_TYPES.CallExpression &&
  s.expression.callee.type === AST_NODE_TYPES.MemberExpression &&
  s.expression.callee.object.type === AST_NODE_TYPES.Identifier &&
  s.expression.callee.object.name === 'process' &&
  // @vocabulary Node process.exit / process.abort
  ['exit', 'abort'].includes(propertyName(s.expression.callee) ?? '');

const isAlwaysTrue = (test: TSESTree.Expression | null): boolean =>
  test === null ||
  (test.type === AST_NODE_TYPES.Literal && Boolean(test.value));

const isLoop = (n: TSESTree.Node): boolean =>
  n.type === AST_NODE_TYPES.WhileStatement ||
  n.type === AST_NODE_TYPES.DoWhileStatement ||
  n.type === AST_NODE_TYPES.ForStatement ||
  n.type === AST_NODE_TYPES.ForInStatement ||
  n.type === AST_NODE_TYPES.ForOfStatement;

/**
 * A `break` that leaves `scope`: an unlabeled one (`label` null) not owned by
 * a nested loop or switch, or one carrying `label`. Nested functions are
 * another body.
 */
function breaksOut(
  node: TSESTree.Node,
  label: string | null,
  keys: Visitor,
): boolean {
  if (node.type === AST_NODE_TYPES.BreakStatement)
    return label === null ? !node.label : node.label?.name === label;
  if (
    node.type === AST_NODE_TYPES.FunctionDeclaration ||
    node.type === AST_NODE_TYPES.FunctionExpression ||
    node.type === AST_NODE_TYPES.ArrowFunctionExpression ||
    (label === null &&
      (isLoop(node) || node.type === AST_NODE_TYPES.SwitchStatement))
  )
    return false;
  return keys[node.type]!.some((key) => {
    const child = (node as unknown as Record<string, unknown>)[key];
    const list = Array.isArray(child) ? child : [child];
    return list.some(
      (c) =>
        c &&
        typeof (c as TSESTree.Node).type === 'string' &&
        breaksOut(c as TSESTree.Node, label, keys),
    );
  });
}

/** Whether control can fall off the end of `stmt` into whatever follows it. */
function completes(
  stmt: TSESTree.Node,
  keys: Visitor,
  label: string | null = null,
): boolean {
  switch (stmt.type) {
    case AST_NODE_TYPES.ReturnStatement:
    case AST_NODE_TYPES.ThrowStatement:
    case AST_NODE_TYPES.BreakStatement:
    case AST_NODE_TYPES.ContinueStatement:
      return false;
    case AST_NODE_TYPES.ExpressionStatement:
      return !isProcessExit(stmt);
    case AST_NODE_TYPES.BlockStatement:
      return stmt.body.every((s) => completes(s, keys));
    case AST_NODE_TYPES.LabeledStatement:
      return (
        completes(stmt.body, keys, stmt.label.name) ||
        breaksOut(stmt.body, stmt.label.name, keys)
      );
    case AST_NODE_TYPES.IfStatement:
      return (
        !stmt.alternate ||
        completes(stmt.consequent, keys) ||
        completes(stmt.alternate, keys)
      );
    case AST_NODE_TYPES.WhileStatement:
    case AST_NODE_TYPES.ForStatement:
      return (
        !isAlwaysTrue(stmt.test) ||
        breaksOut(stmt.body, null, keys) ||
        (label !== null && breaksOut(stmt.body, label, keys))
      );
    case AST_NODE_TYPES.DoWhileStatement:
      return (
        (!isAlwaysTrue(stmt.test) && completes(stmt.body, keys)) ||
        breaksOut(stmt.body, null, keys) ||
        (label !== null && breaksOut(stmt.body, label, keys))
      );
    case AST_NODE_TYPES.SwitchStatement: {
      const last = stmt.cases[stmt.cases.length - 1];
      return (
        !stmt.cases.some((c) => c.test === null) ||
        stmt.cases.some((c) =>
          c.consequent.some((s) => breaksOut(s, null, keys)),
        ) ||
        !last ||
        last.consequent.every((s) => completes(s, keys))
      );
    }
    case AST_NODE_TYPES.TryStatement: {
      const { block, handler, finalizer } = stmt;
      if (finalizer && !completes(finalizer, keys)) return false;
      return (
        completes(block, keys) || (!!handler && completes(handler.body, keys))
      );
    }
    default:
      return true;
  }
}

/** The root identifier name of `a`, `a.b` or `a[b].c`. */
function rootName(node: TSESTree.Node): string | null {
  if (node.type === AST_NODE_TYPES.Identifier) return node.name;
  return node.type === AST_NODE_TYPES.MemberExpression
    ? rootName(node.object)
    : null;
}

/** Whether `call` ends its promise chain: nothing but `.catch`/`.finally` follows. */
function isLastInChain(call: TSESTree.CallExpression): boolean {
  let target: TSESTree.Node = call;
  for (;;) {
    const parent: TSESTree.Node = target.parent!;
    switch (parent.type) {
      case AST_NODE_TYPES.ExpressionStatement:
        return true;
      case AST_NODE_TYPES.UnaryExpression:
        return parent.operator === 'void';
      case AST_NODE_TYPES.SequenceExpression:
        if (parent.expressions[parent.expressions.length - 1] !== target)
          return true;
        target = parent;
        break;
      case AST_NODE_TYPES.ChainExpression:
      case AST_NODE_TYPES.AwaitExpression:
        target = parent;
        break;
      case AST_NODE_TYPES.MemberExpression:
        if (
          parent.object === target &&
          (isMemberCall(parent.parent, 'catch') ||
            isMemberCall(parent.parent, 'finally'))
        ) {
          target = parent.parent;
          break;
        }
        return false;
      default:
        return false;
    }
  }
}

const assignsToGlobalThis = (body: TSESTree.BlockStatement): boolean =>
  body.body.some(
    (s) =>
      s.type === AST_NODE_TYPES.ExpressionStatement &&
      s.expression.type === AST_NODE_TYPES.AssignmentExpression &&
      rootName(s.expression.left) === 'globalThis',
  );

export const requireThenReturn = createRule<RuleOptions, MessageIds>({
  name: 'require-then-return',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/require-then-return.md',
      description:
        'Require a `.then()` callback to return a value or throw on every path, so the next link of the chain gets one',
    },
    messages: {
      thenShouldReturn: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'then() callback does not return',
        description:
          'This `.then()` callback can finish without a `return` or `throw`, so the next link receives `undefined`',
        severity: 'MEDIUM',
        fix: 'Return the value (or the inner promise) the next step needs, or throw',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/require-then-return.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const visit = (fn: Fn) => {
      const call = fn.parent;
      const body = fn.body;
      if (
        body.type !== AST_NODE_TYPES.BlockStatement ||
        !isThenCall(call) ||
        call.arguments[0] !== fn ||
        !completes(body, context.sourceCode.visitorKeys) ||
        (assignsToGlobalThis(body) && isLastInChain(call))
      )
        return;
      context.report({ node: body, messageId: 'thenShouldReturn' });
    };
    return {
      FunctionExpression: visit,
      ArrowFunctionExpression: visit,
    };
  },
});
