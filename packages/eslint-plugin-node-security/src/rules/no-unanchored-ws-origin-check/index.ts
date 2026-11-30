/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unanchored-ws-origin-check
 * Detects a WebSocket handshake that admits an Origin through a regex missing
 * its `^` or `$` anchor.
 * CWE-1385: Missing Origin Validation in WebSockets
 *
 * Browsers attach cookies to a cross-site WebSocket handshake, so the Origin
 * header is the only thing that tells the console's own page apart from an
 * attacker's page riding the admin's session (cross-site WebSocket hijacking).
 * An allowlist written as `/^https:\/\/console\.corp\.local/` admits
 * `https://console.corp.local.attacker.example`, a host the attacker owns. The
 * protocol-ctf ws-2 lab is this shape.
 *
 * ## What is reported
 *
 * `R.test(origin)`, `R.exec(origin)` or `origin.match(R)` where `R` is a regex
 * literal (inline or through a `const`) with a top-level alternative that does
 * not start with `^` or does not end with an unescaped `$`, and `origin` is the
 * handshake's Origin header (inline or through a `const`, `?? ''` and `?.`
 * allowed), read from:
 *
 * - `req.headers.origin` of an `.on('upgrade', (req) => ...)` listener,
 * - `req.headers.origin` of a ws server's `.on('connection', (ws, req) => ...)`,
 * - `info.origin` / `info.req.headers.origin` of a `verifyClient` callback in
 *   `new WebSocketServer({...})` options.
 *
 * ## What is not reported (the ceilings)
 *
 * - `new RegExp(string)` is not evaluated.
 * - An alternative wrapped in its own group, `(^a$)|(^b$)`, is read as
 *   unanchored: write `^(?:a|b)$`.
 * - Origin checks in plain HTTP handlers (CORS) are out of scope here.
 *
 * @see https://cwe.mitre.org/data/definitions/1385.html
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  formatLLMMessage,
  MessageIcons,
  createRule,
  AST_NODE_TYPES,
  objectKeyName,
  propertyName,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';
import { constInitializerOf } from '../../utils/const-value';
import { findVariable } from '../../utils/provenance';
import { inlineListener, isWsServer } from '../../utils/ws-server';

type MessageIds = 'unanchoredOriginCheck';
type RuleOptions = [];
type SourceCode = TSESLint.SourceCode;

/** Top-level `|` alternatives of a regex source, skipping escapes, groups and classes. */
export function alternatives(pattern: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let inClass = false;
  let start = 0;
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === '\\') i++;
    else if (inClass) inClass = c !== ']';
    else if (c === '[') inClass = true;
    else if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (c === '|' && depth === 0) {
      out.push(pattern.slice(start, i));
      start = i + 1;
    }
  }
  out.push(pattern.slice(start));
  return out;
}

/** Ends in a `$` that an odd run of backslashes does not escape. */
function endsAnchored(alt: string): boolean {
  if (!alt.endsWith('$')) return false;
  let slashes = 0;
  for (let i = alt.length - 2; alt[i] === '\\'; i--) slashes++;
  return slashes % 2 === 0;
}

export function isFullyAnchored(pattern: string): boolean {
  return alternatives(pattern).every(
    (alt) => alt.startsWith('^') && endsAnchored(alt),
  );
}

function regexPattern(
  sourceCode: SourceCode,
  node: TSESTree.Node,
): string | null {
  const value =
    node.type === AST_NODE_TYPES.Identifier
      ? constInitializerOf(sourceCode, node)
      : node;
  return value?.type === AST_NODE_TYPES.Literal && 'regex' in value
    ? value.regex.pattern
    : null;
}

/** Which handshake object this parameter is: the request, the verifyClient info, or neither. */
function handshakeRole(
  sourceCode: SourceCode,
  id: TSESTree.Identifier,
): 'request' | 'info' | null {
  const def = findVariable(sourceCode, id)?.defs[0];
  if (def?.type !== 'Parameter') return null;
  const fn = def.node;
  if (
    fn.type !== AST_NODE_TYPES.ArrowFunctionExpression &&
    fn.type !== AST_NODE_TYPES.FunctionExpression
  )
    return null;
  const index = fn.params.indexOf(def.name as TSESTree.Parameter);
  const parent = fn.parent;
  if (parent?.type === AST_NODE_TYPES.CallExpression) {
    const listener = inlineListener(parent);
    if (listener?.fn !== fn) return null;
    if (listener.event === 'upgrade' && index === 0) return 'request';
    if (
      listener.event === 'connection' &&
      index === 1 &&
      isWsServer(sourceCode, listener.emitter)
    )
      return 'request';
    return null;
  }
  const options = parent?.parent;
  const server = options?.parent;
  return parent?.type === AST_NODE_TYPES.Property &&
    parent.value === fn &&
    objectKeyName(parent) === 'verifyClient' &&
    index === 0 &&
    server?.type === AST_NODE_TYPES.NewExpression &&
    server.arguments[0] === options &&
    isWsServer(sourceCode, server)
    ? 'info'
    : null;
}

function isHandshakeOrigin(
  sourceCode: SourceCode,
  node: TSESTree.Node,
  depth = 0,
): boolean {
  let bare = unwrapTypeSyntax(node);
  if (bare.type === AST_NODE_TYPES.ChainExpression) bare = bare.expression;
  if (bare.type === AST_NODE_TYPES.LogicalExpression)
    return isHandshakeOrigin(sourceCode, bare.left, depth);
  if (bare.type === AST_NODE_TYPES.Identifier) {
    const init = depth < 4 ? constInitializerOf(sourceCode, bare) : null;
    return init !== null && isHandshakeOrigin(sourceCode, init, depth + 1);
  }
  if (
    bare.type !== AST_NODE_TYPES.MemberExpression ||
    propertyName(bare) !== 'origin'
  )
    return false;
  const holder = bare.object;
  // `info.origin`
  if (holder.type === AST_NODE_TYPES.Identifier)
    return handshakeRole(sourceCode, holder) === 'info';
  // `req.headers.origin` / `info.req.headers.origin`
  if (
    holder.type !== AST_NODE_TYPES.MemberExpression ||
    propertyName(holder) !== 'headers'
  )
    return false;
  const req = holder.object;
  if (req.type === AST_NODE_TYPES.Identifier)
    return handshakeRole(sourceCode, req) === 'request';
  return (
    req.type === AST_NODE_TYPES.MemberExpression &&
    propertyName(req) === 'req' &&
    req.object.type === AST_NODE_TYPES.Identifier &&
    handshakeRole(sourceCode, req.object) === 'info'
  );
}

export const noUnanchoredWsOriginCheck = createRule<RuleOptions, MessageIds>({
  name: 'no-unanchored-ws-origin-check',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-node-security/docs/rules/no-unanchored-ws-origin-check.md',
      description:
        'Disallow a WebSocket Origin allowlist regex without ^ and $ anchors',
      cwe: 'CWE-1385',
      cvss: 8.1,
    },
    messages: {
      unanchoredOriginCheck: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Unanchored WebSocket Origin check',
        cwe: 'CWE-1385',
        description:
          "This regex decides whether a WebSocket handshake's Origin is trusted, and one of its alternatives lacks a ^ or $ anchor. Browsers send cookies on cross-site WebSocket handshakes, so an attacker's page at https://trusted.example.attacker.example (or https://eviltrusted.example) passes the check and drives the victim's session.",
        severity: 'HIGH',
        fix: 'Anchor every alternative at both ends (/^https:\\/\\/console\\.example$/), or compare against a Set of exact origins: ALLOWED_ORIGINS.has(req.headers.origin).',
        documentationLink: 'https://cwe.mitre.org/data/definitions/1385.html',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        if (callee.type !== AST_NODE_TYPES.MemberExpression) return;
        const method = propertyName(callee);
        const [arg] = node.arguments;
        if (!arg) return;
        const pair =
          method === 'test' || method === 'exec'
            ? { regex: callee.object, origin: arg }
            : method === 'match'
              ? { regex: arg, origin: callee.object }
              : null;
        if (!pair) return;
        const sourceCode = context.sourceCode;
        const pattern = regexPattern(sourceCode, pair.regex);
        if (
          pattern === null ||
          isFullyAnchored(pattern) ||
          !isHandshakeOrigin(sourceCode, pair.origin)
        )
          return;
        context.report({ node, messageId: 'unanchoredOriginCheck' });
      },
    };
  },
});
