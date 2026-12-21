/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-array-push-result
 * `push` and `unshift` return the new length, not the array. So
 * `reduce((acc, x) => acc.push(x), [])` hands a number to the next step, and
 * `return list.push(item)` returns a count where callers expect the list.
 * Reported: a `.push(...)` / `.unshift(...)` with arguments whose result is
 * used. Skipped: a discarded result (a statement, `void`, the branch of a
 * ternary or `||` that is itself a statement, a non-last sequence item), a result whose
 * member is read (`router.push(...).catch(...)`), the expression body of a
 * `forEach` callback (or a `return` in one, or a `deepForEach` helper, or a
 * two-argument lodash `forEach(list, fn)`), a result compared with a number
 * literal (`scans.push(scan) === 1`: the length is what is wanted),
 * `super.push(...)`, a result cast to a non-number type
 * (`q.push(x) as Promise<T>`), a receiver the source proves
 * is not an array, and the well-known non-array `push` APIs below.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';
import { knownArray, knownNotArray } from '../../lib/array-receiver';

const COMPARISON = new Set(['===', '!==', '==', '!=', '<', '<=', '>', '>=']);

type MessageIds = 'pushResult';
type RuleOptions = [];

// @vocabulary Node.js streams and the Vue / Angular routers expose a `push` that is not Array#push
const NON_ARRAY_PUSH = new Set([
  'stream',
  'router',
  'this',
  'this.router',
  'this.$router',
  'this.stream',
  'process.stdin',
  'process.stdout',
  'process.stderr',
]);

/** `this.a.b` → `'this.a.b'`, `a.b` → `'a.b'`, else `null`. */
function receiverPath(n: TSESTree.Node): string | null {
  if (n.type === AST_NODE_TYPES.ThisExpression) return 'this';
  if (n.type === AST_NODE_TYPES.Identifier) return n.name;
  if (n.type !== AST_NODE_TYPES.MemberExpression || n.computed) return null;
  const head = receiverPath(n.object);
  const name = propertyName(n);
  return head === null || name === null ? null : `${head}.${name}`;
}

/** Climb `a?.push(x)`, `push(x)!` and `push(x) as T` to the outermost node. */
function outermost(n: TSESTree.Node): TSESTree.Node {
  let node = n;
  while (
    node.parent?.type === AST_NODE_TYPES.ChainExpression ||
    node.parent?.type === AST_NODE_TYPES.TSNonNullExpression ||
    node.parent?.type === AST_NODE_TYPES.TSAsExpression ||
    node.parent?.type === AST_NODE_TYPES.TSSatisfiesExpression ||
    node.parent?.type === AST_NODE_TYPES.TSTypeAssertion
  )
    node = node.parent;
  return node;
}

/**
 * Climb `c ? a.push(x) : b`, `ok || a.push(x)` and `(a.push(x), y)` to the
 * node whose value is actually consumed; `null` when a sequence drops it.
 */
function consumer(n: TSESTree.Node): TSESTree.Node | null {
  let node = n;
  for (;;) {
    const parent = node.parent!;
    if (
      (parent.type === AST_NODE_TYPES.ConditionalExpression &&
        parent.test !== node) ||
      (parent.type === AST_NODE_TYPES.LogicalExpression &&
        parent.right === node)
    )
      node = parent;
    else if (parent.type === AST_NODE_TYPES.SequenceExpression) {
      if (parent.expressions.at(-1) !== node) return null;
      node = parent;
    } else return node;
  }
}

/** `q.push(x) as Promise<T>`: the author asserts a non-number, so not Array#push. */
function castAway(n: TSESTree.Node, top: TSESTree.Node): boolean {
  for (let node = n; node !== top;) {
    node = node.parent!;
    if (
      (node.type === AST_NODE_TYPES.TSAsExpression ||
        node.type === AST_NODE_TYPES.TSTypeAssertion) &&
      node.typeAnnotation.type !== AST_NODE_TYPES.TSNumberKeyword
    )
      return true;
  }
  return false;
}

/** Names of iterators that drop the value their callback returns. */
function dropsCallbackValue(call: TSESTree.CallExpression): boolean {
  const callee = call.callee;
  if (callee.type === AST_NODE_TYPES.MemberExpression)
    return /^forEach$|[a-z\d]ForEach$/.test(propertyName(callee) ?? '');
  // A bare `forEach(list, fn)` is lodash's; `deepForEach(list, fn)` is a helper.
  return (
    callee.type === AST_NODE_TYPES.Identifier &&
    (/[a-z\d]ForEach$/.test(callee.name) ||
      (callee.name === 'forEach' && call.arguments.length >= 2))
  );
}

/**
 * `xs.forEach(x => out.push(x))`, `forEach(xs, (x) => { return out.push(x); })`:
 * the iterator drops the callback's value, expression body or `return` alike.
 */
function callbackValueDropped(n: TSESTree.Node): boolean {
  let fn = n.parent!;
  if (fn.type === AST_NODE_TYPES.ReturnStatement) {
    for (let up: TSESTree.Node | undefined = fn.parent; up; up = up.parent) {
      if (
        up.type === AST_NODE_TYPES.ArrowFunctionExpression ||
        up.type === AST_NODE_TYPES.FunctionExpression ||
        up.type === AST_NODE_TYPES.FunctionDeclaration
      ) {
        fn = up;
        break;
      }
    }
  } else if (
    fn.type !== AST_NODE_TYPES.ArrowFunctionExpression ||
    fn.body !== n
  )
    return false;
  const call = fn.parent;
  return (
    call?.type === AST_NODE_TYPES.CallExpression &&
    call.arguments.includes(fn as TSESTree.CallExpressionArgument) &&
    dropsCallbackValue(call)
  );
}

/** `scans.push(scan) === 1`: compared with a number, so the length is wanted. */
function comparedWithNumber(n: TSESTree.Node): boolean {
  const parent = n.parent;
  if (
    parent?.type !== AST_NODE_TYPES.BinaryExpression ||
    !COMPARISON.has(parent.operator)
  )
    return false;
  const other = parent.left === n ? parent.right : parent.left;
  return other.type === AST_NODE_TYPES.Literal && Number.isFinite(other.value);
}

export const noArrayPushResult = createRule<RuleOptions, MessageIds>({
  name: 'no-array-push-result',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-array-push-result.md',
      description:
        'Disallow using the result of `Array#push()` / `Array#unshift()`, which is the new length, not the array',
    },
    messages: {
      pushResult: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: '{{method}}() result used',
        description:
          '`.{{method}}()` returns the new length, not the array, so this value is a number',
        severity: 'MEDIUM',
        fix: 'Call `.{{method}}()` as its own statement, then use the array',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-array-push-result.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (
          node.arguments.length === 0 ||
          callee.type !== AST_NODE_TYPES.MemberExpression
        )
          return;
        const method = propertyName(callee);
        if (method !== 'push' && method !== 'unshift') return;
        const typed = outermost(node);
        if (castAway(node, typed)) return;
        const top = consumer(typed);
        if (
          top === null ||
          callbackValueDropped(top) ||
          comparedWithNumber(top)
        )
          return;
        const parent = top.parent!;
        if (
          parent.type === AST_NODE_TYPES.ExpressionStatement ||
          (parent.type === AST_NODE_TYPES.UnaryExpression &&
            parent.operator === 'void') ||
          (parent.type === AST_NODE_TYPES.MemberExpression &&
            parent.object === top)
        )
          return;
        const receiver = callee.object;
        if (receiver.type === AST_NODE_TYPES.Super) return;
        if (knownNotArray(receiver, context.sourceCode)) return;
        if (
          method === 'push' &&
          !callee.computed &&
          NON_ARRAY_PUSH.has(receiverPath(receiver) ?? '') &&
          !knownArray(receiver, context.sourceCode)
        )
          return;
        context.report({
          node: callee.property,
          messageId: 'pushResult',
          data: { method },
        });
      },
    };
  },
});
