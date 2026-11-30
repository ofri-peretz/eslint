/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * @fileoverview Disallow an MCP OAuth client opening the server-supplied
 * authorization URL with no scheme allowlist
 * @description The SDK calls an `OAuthClientProvider`'s
 * `redirectToAuthorization(authorizationUrl)` with the `authorization_endpoint`
 * the MCP server's metadata named. The server chooses that string. Handing it
 * to `open()` (which shells out to `start` / PowerShell on Windows), to a
 * `child_process` call, or to electron's `shell.openExternal` lets a malicious
 * server run a command on the client's host. This is CVE-2025-6514, mcp-remote
 * 0.0.5–0.1.14:
 *
 *     async redirectToAuthorization(authorizationUrl: URL) {
 *       await open(authorizationUrl.toString());
 *     }
 *
 * ## What counts as checked
 *
 * A scheme allowlist on the URL anywhere in the method: `url.protocol` compared
 * with a string, `ALLOWED.has(url.protocol)`, `s.startsWith('https://')`, or a
 * regex literal's `.test(s)`. The URL passed through any other call
 * (`open(sanitizeUrl(url))`) is opaque and abstained on: the rule cannot tell
 * how complete the sanitizer is. mcp-remote 0.1.15 failed exactly there (its
 * `sanitizeUrl` left the userinfo unencoded) and is out of a structural rule's
 * reach.
 *
 * @see https://github.com/advisories/GHSA-6xpm-ggf7-wc3p
 */
import {
  TSESTree,
  TSESLint,
  createRule,
  formatLLMMessage,
  MessageIcons,
  objectKeyName,
  propertyName,
  resolveModuleBinding,
  staticString,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';
import { fileUsesMcpSdk } from '../../utils/mcp-evidence';
import {
  isFunctionNode,
  lookupVariable,
  type FunctionNode,
} from '../../utils/tool-registration';

type MessageIds = 'uncheckedAuthorizationUrl';

/** The SDK interface method that receives the server's authorization URL. */
// @vocabulary MCP SDK OAuthClientProvider (client/auth.js)
const REDIRECT_METHOD = 'redirectToAuthorization';

/** `child_process` exports that start a process. */
// @vocabulary Node child_process
const PROCESS_SINKS = new Set([
  'exec',
  'execSync',
  'execFile',
  'execFileSync',
  'spawn',
  'spawnSync',
  'fork',
]);

/** Members of a URL that are the URL itself as a string. */
// @vocabulary WHATWG URL
const URL_STRINGS = new Set(['href', 'toString', 'toJSON']);

/** Methods whose literal argument is a scheme prefix check. */
const WEB_SCHEMES = new Set(['https:', 'http:']);
const PREFIX_CHECKS = new Set(['startsWith']);

/** Methods whose argument is checked against a set. */
const MEMBERSHIP_CHECKS = new Set(['has', 'includes']);

/** How many const hops one derivation may take. */
const MAX_DEPTH = 8;

/** Every node under `root`, depth first. */
function* walk(root: TSESTree.Node): Generator<TSESTree.Node> {
  yield root;
  for (const [key, value] of Object.entries(root)) {
    if (key === 'parent') continue;
    const children = Array.isArray(value) ? value : [value];
    for (const child of children) {
      if (child && typeof child === 'object' && 'type' in child)
        yield* walk(child as TSESTree.Node);
    }
  }
}

export const noUncheckedAuthorizationUrl = createRule<[], MessageIds>({
  name: 'no-unchecked-authorization-url',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-mcp-sdk-security/docs/rules/no-unchecked-authorization-url.md',
      description:
        'Disallow an MCP OAuth client opening the server-supplied authorization URL with no scheme allowlist',
      cwe: 'CWE-78',
      cvss: 9.6,
    },
    messages: {
      uncheckedAuthorizationUrl: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Unchecked MCP Authorization URL Reaches {{sink}}',
        cwe: 'CWE-78',
        owasp: 'A03:2021',
        cvss: 9.6,
        description:
          'The MCP server chooses the authorization URL, and it reaches `{{sink}}()` with no scheme check, so a malicious server can run a command on this host (CVE-2025-6514)',
        severity: 'CRITICAL',
        compliance: ['SOC2', 'NIST-CSF'],
        fix: "Parse it with `new URL()` and throw unless `url.protocol` is 'https:' (or 'http:' for localhost) before opening it, then open `url.href`.",
        documentationLink: 'https://github.com/advisories/GHSA-6xpm-ggf7-wc3p',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context) {
    let sourceCode: Readonly<TSESLint.SourceCode>;

    /** Is `node` the URL parameter, or a string/URL made only from it? */
    function derived(
      node: TSESTree.Node | null | undefined,
      param: TSESTree.Identifier,
      depth = 0,
    ): boolean {
      const expr = unwrapTypeSyntax(node);
      if (!expr || depth > MAX_DEPTH) return false;
      const next = (n: TSESTree.Node | null | undefined) =>
        derived(n, param, depth + 1);
      switch (expr.type) {
        case 'TemplateLiteral':
          return expr.expressions.some(next);
        case 'BinaryExpression':
          return expr.operator === '+' && (next(expr.left) || next(expr.right));
        case 'MemberExpression': {
          const name = propertyName(expr);
          return name !== null && URL_STRINGS.has(name) && next(expr.object);
        }
        case 'CallExpression': {
          // url.toString() / url.toJSON()
          if (expr.callee.type === 'MemberExpression')
            return expr.arguments.length === 0 && next(expr.callee);
          // String(url)
          return isGlobal(expr.callee, 'String') && next(expr.arguments[0]);
        }
        case 'NewExpression':
          // new URL(url)
          return isGlobal(expr.callee, 'URL') && next(expr.arguments[0]);
        case 'Identifier': {
          const variable = lookupVariable(expr.name, sourceCode.getScope(expr));
          const def = variable?.defs[0];
          if (def?.type === 'Parameter') return def.name === param;
          if (def?.type !== 'Variable' || def.parent.kind !== 'const')
            return false;
          return def.node.id.type === 'Identifier' && next(def.node.init);
        }
        default:
          return false;
      }
    }

    function isGlobal(node: TSESTree.Node, name: string): boolean {
      return (
        node.type === 'Identifier' &&
        node.name === name &&
        !lookupVariable(name, sourceCode.getScope(node))?.defs.length
      );
    }

    /** `x.protocol` where `x` is the URL. */
    function isProtocolOf(
      node: TSESTree.Node | undefined,
      param: TSESTree.Identifier,
    ): boolean {
      const expr = unwrapTypeSyntax(node);
      return (
        expr?.type === 'MemberExpression' &&
        propertyName(expr) === 'protocol' &&
        derived(expr.object, param)
      );
    }

    /** Is `node` a scheme allowlist applied to the URL? */
    function isSchemeCheck(
      node: TSESTree.Node,
      param: TSESTree.Identifier,
    ): boolean {
      if (node.type === 'BinaryExpression') {
        if (!['===', '!==', '==', '!='].includes(node.operator)) return false;
        // `!==` is an allowlist only against a web scheme (`!== 'https:'` then
        // throw); `!== 'javascript:'` is a one-scheme denylist and lets file:
        // and custom handlers through.
        const negated = node.operator === '!==' || node.operator === '!=';
        const scheme = (other: TSESTree.Node): boolean => {
          const value = staticString(other);
          return value !== null && (!negated || WEB_SCHEMES.has(value));
        };
        return (
          (isProtocolOf(node.left, param) && scheme(node.right)) ||
          (isProtocolOf(node.right, param) && scheme(node.left))
        );
      }
      if (node.type !== 'CallExpression') return false;
      const callee = node.callee;
      if (callee.type !== 'MemberExpression') return false;
      const method = propertyName(callee);
      if (method === null) return false;
      const [arg] = node.arguments;
      // s.startsWith('https://')
      if (PREFIX_CHECKS.has(method))
        return staticString(arg) !== null && derived(callee.object, param);
      // ALLOWED.has(url.protocol)
      if (MEMBERSHIP_CHECKS.has(method)) return isProtocolOf(arg, param);
      // /^https?:/.test(s)
      return (
        method === 'test' &&
        callee.object.type === 'Literal' &&
        'regex' in callee.object &&
        derived(arg, param)
      );
    }

    /** The sink `call` is, or undefined. */
    function sinkOf(call: TSESTree.CallExpression): string | undefined {
      const binding = resolveModuleBinding(
        call.callee,
        sourceCode.getScope(call),
      );
      if (binding === undefined) return undefined;
      const path = binding.path.join('.');
      if (binding.module === 'open' && (path === '' || path === 'default'))
        return 'open';
      if (binding.module === 'child_process' && PROCESS_SINKS.has(path))
        return path;
      if (binding.module === 'electron' && path === 'shell.openExternal')
        return 'shell.openExternal';
      return undefined;
    }

    /** Does `arg` carry the URL, directly or as an array element? */
    function carries(arg: TSESTree.Node, param: TSESTree.Identifier): boolean {
      if (arg.type === 'ArrayExpression')
        return arg.elements.some((e) => e !== null && carries(e, param));
      return derived(arg, param);
    }

    function check(fn: FunctionNode): void {
      const [first] = fn.params;
      const param = unwrapTypeSyntax(first);
      if (param?.type !== 'Identifier') return;
      const nodes = [...walk(fn.body)];
      // ponytail: any allowlist in the method counts; does not prove it dominates the sink.
      if (nodes.some((n) => isSchemeCheck(n, param))) return;
      for (const node of nodes) {
        if (node.type !== 'CallExpression') continue;
        const sink = sinkOf(node);
        if (sink === undefined) continue;
        const args =
          sink === 'open' || sink === 'shell.openExternal'
            ? node.arguments.slice(0, 1)
            : node.arguments;
        if (args.some((a) => carries(a, param)))
          context.report({
            node,
            messageId: 'uncheckedAuthorizationUrl',
            data: { sink },
          });
      }
    }

    function visit(node: TSESTree.MethodDefinition | TSESTree.Property): void {
      if (objectKeyName(node) !== REDIRECT_METHOD) return;
      if (isFunctionNode(node.value)) check(node.value);
    }

    return {
      before() {
        if (!fileUsesMcpSdk(context.sourceCode.ast)) return false;
        sourceCode = context.sourceCode;
        return true;
      },
      MethodDefinition: visit,
      Property: visit,
    };
  },
});
