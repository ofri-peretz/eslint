/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Is this expression a `ws` WebSocket server, proven by import provenance?
 *
 * Shared by the two rules that read a `ws` server's callbacks
 * (`require-ws-message-authorization`, `no-unanchored-ws-origin-check`), so a
 * `connection` listener on some other emitter (socket.io, net) never triggers
 * either of them.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  propertyName,
  resolveModuleBinding,
  staticString,
} from '@interlace/eslint-devkit';
import { constInitializerOf } from './const-value';

/**
 * Export paths of the `ws` package that construct a server.
 *
 * @protocol-constant The `ws` package's own server constructor exports; a fixed API surface, not a vocabulary a consumer could extend
 */
const WS_SERVER_EXPORTS: ReadonlySet<string> = new Set([
  'WebSocketServer',
  'Server',
  'WebSocket.Server',
  'default.Server',
  'default.WebSocketServer',
]);

/**
 * EventEmitter methods that register a listener.
 *
 * @protocol-constant The EventEmitter method names Node defines for registering a listener; a fixed API surface of the platform
 */
const LISTENER_METHODS: ReadonlySet<string> = new Set([
  'on',
  'once',
  'addListener',
  'prependListener',
  'prependOnceListener',
]);

/** `new WebSocketServer(...)` from `ws`, inline or through a `const`. */
export function isWsServer(
  sourceCode: TSESLint.SourceCode,
  node: TSESTree.Node,
): boolean {
  const value =
    node.type === AST_NODE_TYPES.Identifier
      ? constInitializerOf(sourceCode, node)
      : node;
  if (value?.type !== AST_NODE_TYPES.NewExpression) return false;
  const binding = resolveModuleBinding(
    value.callee,
    sourceCode.getScope(value),
  );
  return (
    binding?.module === 'ws' && WS_SERVER_EXPORTS.has(binding.path.join('.'))
  );
}

export type ListenerFunction =
  | TSESTree.ArrowFunctionExpression
  | TSESTree.FunctionExpression;

/**
 * `emitter.on('<event>', fn)` with an inline function: returns the emitter and
 * the function, or `null`.
 */
export function inlineListener(call: TSESTree.CallExpression): {
  event: string;
  emitter: TSESTree.Expression;
  fn: ListenerFunction;
} | null {
  const { callee } = call;
  if (callee.type !== AST_NODE_TYPES.MemberExpression) return null;
  const method = propertyName(callee);
  const event = staticString(call.arguments[0]);
  const fn = call.arguments[1];
  if (method === null || !LISTENER_METHODS.has(method) || event === null)
    return null;
  if (
    fn?.type !== AST_NODE_TYPES.ArrowFunctionExpression &&
    fn?.type !== AST_NODE_TYPES.FunctionExpression
  )
    return null;
  return { event, emitter: callee.object, fn };
}
