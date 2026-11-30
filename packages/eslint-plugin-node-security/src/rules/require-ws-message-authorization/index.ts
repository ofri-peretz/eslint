/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: require-ws-message-authorization
 * Detects a `ws` message handler that reads or writes a record chosen by the
 * message without checking that record against the connection's user.
 * CWE-639: Authorization Bypass Through User-Controlled Key
 *
 * A WebSocket authenticates once, at login or upgrade; every message after
 * that carries its own target (`{ type: 'join', room: 'staff' }`). A handler
 * that indexes server state with that target and sends the result back hands
 * any logged-in user any record. The protocol-ctf ws-1 lab is this shape: its
 * `say` handler checks `USERS[ws.user].rooms.includes(msg.room)`, its `join`
 * handler checks only that the room exists, so `join staff` leaks the staff
 * history to a guest.
 *
 * ## What is reported
 *
 * Inside an inline `ws.on('message', fn)` registered in an inline
 * `wss.on('connection', (ws) => ...)` listener, where `wss` is proven by import
 * provenance to be a `ws` server: a computed access `STORE[key]` where
 *
 * - `key` is derived from the handler's parameters (the raw frame, through
 *   `JSON.parse`, destructuring and assignment), and
 * - `STORE` is neither the connection (`ws.drafts[...]`, its own state) nor
 *   derived from the message, and
 * - the access is USED: it reaches a call argument (sent, stringified,
 *   broadcast) or a method is called on it (`ROOMS[key].push(...)`), and
 * - no guard covers it. A guard is an `if` / ternary / `&&` around the access,
 *   or an earlier `if` in an enclosing block whose consequent returns or
 *   throws, whose test names BOTH the connection's identity (a `ws.<prop>`
 *   read, or a variable derived from one) AND the same key.
 *
 * ## What is not reported (the ceilings)
 *
 * - A lookup bound to a variable (`const u = USERS[msg.user]`) or only tested
 *   (`if (!HISTORY[msg.room])`) is not followed: the login credential check
 *   has exactly that shape, and the value never leaves the server as written.
 * - Handlers passed by reference, servers built in another file, and the
 *   `handleUpgrade` callback form are not followed.
 * - The guard's polarity is not checked: `if (isMember(ws.user, k)) return;`
 *   counts as a guard. It proves the author compared the two, not that the
 *   comparison is right.
 *
 * @see https://cwe.mitre.org/data/definitions/639.html
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  formatLLMMessage,
  MessageIcons,
  createRule,
  AST_NODE_TYPES,
} from '@interlace/eslint-devkit';
import { inlineListener, isWsServer } from '../../utils/ws-server';
import type { ListenerFunction } from '../../utils/ws-server';

type MessageIds = 'unauthorizedMessageAccess';
type RuleOptions = [];
type Scope = TSESLint.Scope.Scope;
type Reference = TSESLint.Scope.Reference;
type Variable = TSESLint.Scope.Variable;

function within(node: TSESTree.Node, outer: TSESTree.Node): boolean {
  return node.range[0] >= outer.range[0] && node.range[1] <= outer.range[1];
}

function referencesIn(scope: Scope): Reference[] {
  return [...scope.references, ...scope.childScopes.flatMap(referencesIn)];
}

function exits(statement: TSESTree.Statement): boolean {
  const last =
    statement.type === AST_NODE_TYPES.BlockStatement
      ? statement.body.at(-1)
      : statement;
  return (
    last?.type === AST_NODE_TYPES.ReturnStatement ||
    last?.type === AST_NODE_TYPES.ThrowStatement
  );
}

/** Does the access's value leave the expression: a call argument, or a method receiver? */
function isUsed(access: TSESTree.MemberExpression): boolean {
  let node: TSESTree.Node = access;
  if (
    node.parent?.type === AST_NODE_TYPES.MemberExpression &&
    node.parent.object === node &&
    node.parent.parent?.type === AST_NODE_TYPES.CallExpression &&
    node.parent.parent.callee === node.parent
  )
    return true;
  for (;;) {
    // ponytail: the climb always stops at the enclosing ws.on(...) call, never at Program.
    const parent: TSESTree.Node = node.parent!;
    if (parent.type === AST_NODE_TYPES.CallExpression)
      return parent.arguments.includes(node as TSESTree.CallExpressionArgument);
    const passesThrough =
      parent.type === AST_NODE_TYPES.ObjectExpression ||
      parent.type === AST_NODE_TYPES.ArrayExpression ||
      parent.type === AST_NODE_TYPES.SpreadElement ||
      parent.type === AST_NODE_TYPES.TemplateLiteral ||
      (parent.type === AST_NODE_TYPES.Property && parent.value === node) ||
      (parent.type === AST_NODE_TYPES.ConditionalExpression &&
        parent.test !== node) ||
      (parent.type === AST_NODE_TYPES.LogicalExpression &&
        parent.right === node);
    if (!passesThrough) return false;
    node = parent;
  }
}

export const requireWsMessageAuthorization = createRule<
  RuleOptions,
  MessageIds
>({
  name: 'require-ws-message-authorization',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-node-security/docs/rules/require-ws-message-authorization.md',
      description:
        'Require a ws message handler to check a message-chosen record against the connection user',
      cwe: 'CWE-639',
      cvss: 6.5,
    },
    messages: {
      unauthorizedMessageAccess: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'WebSocket message without authorization',
        cwe: 'CWE-639',
        description:
          "This ws message handler reads or writes a record chosen by a key from the message, and no check before it compares that key with the connection user. Logging in once does not authorize every later message: any authenticated client can name another user's room, document or account and get it.",
        severity: 'HIGH',
        fix: "Before the access, check the key against the connection's identity and stop on failure, e.g. `if (!USERS[ws.user].rooms.includes(msg.room)) return send({ error: 'forbidden' });`.",
        documentationLink: 'https://cwe.mitre.org/data/definitions/639.html',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** Token-exact: does `key`'s token sequence occur inside `test`? */
    function mentionsKey(test: TSESTree.Node, key: TSESTree.Node): boolean {
      const spell = (node: TSESTree.Node) =>
        ` ${context.sourceCode
          .getTokens(node)
          .map((token) => token.value)
          .join(' ')} `;
      return spell(test).includes(spell(key));
    }

    function checkHandler(
      connection: ListenerFunction,
      socket: Variable,
      handler: ListenerFunction,
    ): void {
      // Identity: `ws.<prop>` reads, and variables assigned from one.
      const identity: TSESTree.Node[] = socket.references
        .map((ref) => ref.identifier.parent)
        .filter(
          (parent): parent is TSESTree.MemberExpression =>
            parent?.type === AST_NODE_TYPES.MemberExpression &&
            !(
              parent.parent?.type === AST_NODE_TYPES.CallExpression &&
              parent.parent.callee === parent
            ),
        );
      const connectionRefs = referencesIn(
        context.sourceCode.getScope(connection),
      );
      const derived = new Set(
        connectionRefs
          .filter(
            (ref) =>
              ref.writeExpr &&
              identity.some((read) => within(read, ref.writeExpr!)),
          )
          .map((ref) => ref.resolved),
      );
      for (const ref of connectionRefs)
        if (ref.isRead() && derived.has(ref.resolved))
          identity.push(ref.identifier);

      // Taint: the handler's parameters and everything assigned from them.
      const refs = referencesIn(context.sourceCode.getScope(handler));
      const tainted = new Set<Variable | null>(
        context.sourceCode.getDeclaredVariables(handler),
      );
      const isTainted = (expr: TSESTree.Node) =>
        refs.some(
          (ref) => tainted.has(ref.resolved) && within(ref.identifier, expr),
        );
      for (let grew = true; grew;) {
        grew = false;
        for (const ref of refs) {
          if (
            ref.writeExpr &&
            !tainted.has(ref.resolved) &&
            isTainted(ref.writeExpr)
          ) {
            tainted.add(ref.resolved);
            grew = true;
          }
        }
      }

      const guards = (test: TSESTree.Node, key: TSESTree.Node) =>
        identity.some((read) => within(read, test)) && mentionsKey(test, key);

      function isGuarded(access: TSESTree.MemberExpression): boolean {
        let child: TSESTree.Node = access;
        while (child !== handler) {
          const parent: TSESTree.Node = child.parent!;
          const test =
            parent.type === AST_NODE_TYPES.IfStatement &&
            parent.consequent === child
              ? parent.test
              : parent.type === AST_NODE_TYPES.ConditionalExpression &&
                  parent.test !== child
                ? parent.test
                : parent.type === AST_NODE_TYPES.LogicalExpression &&
                    parent.operator === '&&' &&
                    parent.right === child
                  ? parent.left
                  : null;
          if (test && guards(test, access.property)) return true;
          if (parent.type === AST_NODE_TYPES.BlockStatement) {
            for (const statement of parent.body) {
              if (statement === child) break;
              if (
                statement.type === AST_NODE_TYPES.IfStatement &&
                exits(statement.consequent) &&
                guards(statement.test, access.property)
              )
                return true;
            }
          }
          child = parent;
        }
        return false;
      }

      const seen = new Set<TSESTree.Node>();
      for (const ref of refs) {
        if (!tainted.has(ref.resolved) || !ref.isRead()) continue;
        let child: TSESTree.Node = ref.identifier;
        while (child !== handler) {
          const parent: TSESTree.Node = child.parent!;
          if (
            parent.type === AST_NODE_TYPES.MemberExpression &&
            parent.computed &&
            parent.property === child &&
            !seen.has(parent)
          ) {
            seen.add(parent);
            const store = parent.object;
            if (
              !isTainted(store) &&
              !identity.some((read) => within(read, store)) &&
              !socket.references.some((r) => within(r.identifier, store)) &&
              isUsed(parent) &&
              !isGuarded(parent)
            )
              context.report({
                node: parent,
                messageId: 'unauthorizedMessageAccess',
              });
          }
          child = parent;
        }
      }
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const listener = inlineListener(node);
        if (
          listener?.event !== 'connection' ||
          !isWsServer(context.sourceCode, listener.emitter)
        )
          return;
        const param = listener.fn.params[0];
        if (param?.type !== AST_NODE_TYPES.Identifier) return;
        const socket = context.sourceCode
          .getDeclaredVariables(listener.fn)
          .find((variable) => variable.identifiers.includes(param))!;
        for (const ref of socket.references) {
          const call = ref.identifier.parent?.parent;
          if (call?.type !== AST_NODE_TYPES.CallExpression) continue;
          const message = inlineListener(call);
          if (
            message?.event === 'message' &&
            message.emitter === ref.identifier
          )
            checkHandler(listener.fn, socket, message.fn);
        }
      },
    };
  },
});
