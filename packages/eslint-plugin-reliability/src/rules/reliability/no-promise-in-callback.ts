/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-promise-in-callback
 * A promise started inside a Node-style callback (a function whose first
 * parameter is `err` or `error`) is not tied to anything: the callback's
 * caller does not wait for it, and its rejection becomes an unhandled
 * rejection. Reported: a promise chain (`.then()`, `.catch()`, `.finally()`, or
 * a `Promise.all/allSettled/any/race/reject/resolve` call) started inside such
 * a callback, once per chain, unless the chain is returned.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'promiseInCallback';
type RuleOptions = [];

const CHAIN = new Set(['then', 'catch', 'finally']);
const STATICS = new Set([
  'all',
  'allSettled',
  'any',
  'race',
  'reject',
  'resolve',
]);

/** `x.then()`, `x.catch()`, `x.finally()`, anything called on such a chain, or `Promise.all()` and friends. */
function isPromiseCall(n: TSESTree.Node): n is TSESTree.CallExpression {
  if (
    n.type !== AST_NODE_TYPES.CallExpression ||
    n.callee.type !== AST_NODE_TYPES.MemberExpression
  )
    return false;
  const { callee } = n;
  const name = propertyName(callee) ?? '';
  return (
    CHAIN.has(name) ||
    isPromiseCall(callee.object) ||
    (callee.object.type === AST_NODE_TYPES.Identifier &&
      callee.object.name === 'Promise' &&
      STATICS.has(name))
  );
}

const isChainHandler = (fn: TSESTree.Node): boolean =>
  fn.parent!.type === AST_NODE_TYPES.CallExpression &&
  fn.parent.callee.type === AST_NODE_TYPES.MemberExpression &&
  // @vocabulary ECMAScript Promise.prototype methods
  ['then', 'catch'].includes(propertyName(fn.parent.callee) ?? '');

/** A function taking `(err, ...)` that is not itself a `.then()` / `.catch()` handler. */
function isNodeCallback(n: TSESTree.Node): boolean {
  if (
    n.type !== AST_NODE_TYPES.FunctionExpression &&
    n.type !== AST_NODE_TYPES.ArrowFunctionExpression &&
    n.type !== AST_NODE_TYPES.FunctionDeclaration
  )
    return false;
  const first = n.params[0];
  return (
    first?.type === AST_NODE_TYPES.Identifier &&
    (first.name === 'err' || first.name === 'error') &&
    !isChainHandler(n)
  );
}

export const noPromiseInCallback = createRule<RuleOptions, MessageIds>({
  name: 'no-promise-in-callback',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-promise-in-callback.md',
      description:
        'Disallow starting a promise chain inside a Node-style `(err, data)` callback, where nothing waits for it',
    },
    messages: {
      promiseInCallback: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Promise inside a callback',
        description:
          'This promise starts inside a Node-style callback, so nothing waits for it and its rejection goes unhandled',
        severity: 'MEDIUM',
        fix: 'Make the outer function promise-based (`util.promisify`), or return this promise to the caller',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-promise-in-callback.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        if (!isPromiseCall(node)) return;
        const { parent } = node;
        // Only the top of a chain decides; a returned chain is handed back.
        if (
          parent.type === AST_NODE_TYPES.ReturnStatement ||
          (parent.type === AST_NODE_TYPES.MemberExpression &&
            parent.object === node &&
            parent.parent.type === AST_NODE_TYPES.CallExpression)
        )
          return;
        for (let n: TSESTree.Node | undefined = parent; n; n = n.parent) {
          if (isNodeCallback(n)) {
            context.report({
              node: node.callee,
              messageId: 'promiseInCallback',
            });
            return;
          }
        }
      },
    };
  },
});
