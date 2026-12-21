/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * @fileoverview Disallow an MCP tool argument choosing the host an outbound
 * HTTP request goes to
 * @description An MCP server usually runs next to things the model must not
 * reach — a cloud metadata endpoint (`169.254.169.254`), an admin port on
 * localhost, a VPC-internal service. A tool that fetches a URL the model
 * supplied lets whatever steers the model make the server request any of them
 * and read the answer back (CWE-918).
 *
 * ## What is reported
 *
 * A tool argument (or resource-template variable) that decides the ORIGIN of a
 * request sent with `fetch`, `node-fetch`, `undici`, `axios`, `got` or
 * `http(s).get/request`:
 *
 *     fetch(url)                          // the argument is the URL
 *     fetch(`https://${host}/status`)     // it is the host
 *     fetch(`${BASE}${path}`)             // `@evil.example` still lands in the authority
 *     axios.get(new URL(target, BASE))    // an absolute URL overrides the base
 *
 * An argument interpolated AFTER a fixed origin — `` `https://api.github.com/repos/${owner}` ``
 * or `new URL(`/v1/${id}`, BASE)` — does not choose the host and is not
 * reported. The cut is the first `/`, `?` or `#` that follows a host
 * character in the fixed text before the argument.
 *
 * ## What is an allowlist check
 *
 * An `if` that checks the URL — `ALLOWED_HOSTS.has(url.hostname)`,
 * `url.origin !== API_ORIGIN`, `target.startsWith('https://api.example.com/')`,
 * a validator call — and exits before the request or wraps it. A same-file
 * helper that checks its parameter before returning sanitises its result.
 *
 * ## Overlap
 *
 * `secure-coding` / `node-security` SSRF checks are source-agnostic. Inside an
 * MCP tool handler the source is the handler's own parameter, so this rule
 * owns the finding there (owner decision, 2026-10: tool handlers are this
 * plugin's scope); both may report one line.
 *
 * @see https://modelcontextprotocol.io/specification/2025-06-18/basic/security_best_practices
 */
import {
  TSESTree,
  TSESLint,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
  staticString,
} from '@interlace/eslint-devkit';
import { createGuards, isConversion } from '../../utils/guards';
import { httpRequestOf } from '../../utils/http-clients';
import { createInstanceResolver } from '../../utils/instances';
import { unwrapTypeOnly, valueResolverFor } from '../../utils/module-resolver';
import { createHandlerCollector, servesTools } from '../../utils/tool-handlers';
import {
  constInitializer,
  lookupVariable,
  resolveFunction,
} from '../../utils/tool-registration';
import {
  callSitesIn,
  createFlow,
  flowOptionsFor,
  returnedExpressions,
  STRING_DERIVING,
  type Taint,
} from '../../utils/value-flow';

type MessageIds = 'toolArgToRequestHost';

/**
 * WHATWG URL members that name where a request goes.
 *
 * @vocabulary WHATWG URL Standard
 */
const ORIGIN_MEMBERS = new Set(['hostname', 'host', 'origin']);

const COMPARISONS = new Set(['===', '!==', '==', '!=']);

/** A URL scheme at the start of the fixed text, `https:` / `file:`. */
const SCHEME = /^[a-z][a-z\d+.-]*:/i;

/**
 * Is the authority still open after `prefix`? Once a host character is
 * followed by `/`, `?`, `#` or `\`, the origin is fixed; until then, what
 * comes next is still part of the host (`https://api.x.com` + `.evil.io`,
 * `${BASE}` + `@evil.io`, or a lone `/` + `/evil.io`).
 */
export function authorityOpen(prefix: string): boolean {
  const rest = prefix.replace(SCHEME, '').replace(/^\/\//, '');
  return !/[^/?#\\][/?#\\]/.test(rest);
}

/** How many hops one origin question may follow. */
const MAX_ORIGIN_DEPTH = 12;

/**
 * Members that read a URL object back as its text.
 *
 * @vocabulary WHATWG URL Standard
 */
const URL_TEXT_MEMBERS = new Set(['href', 'toString']);

/** A placeholder for fixed text this file cannot read — never a delimiter. */
const OPAQUE = 'x';

export const noSsrfInTool = createRule<[], MessageIds>({
  name: 'no-ssrf-in-tool',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-mcp-sdk-security/docs/rules/no-ssrf-in-tool.md',
      description:
        'Disallow an MCP tool argument choosing the host an outbound HTTP request is sent to',
      cwe: 'CWE-918',
      cvss: 8.6,
    },
    messages: {
      toolArgToRequestHost: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'MCP Tool Argument Chooses a Request Host',
        cwe: 'CWE-918',
        owasp: 'A10:2021',
        cvss: 8.6,
        description:
          'Tool argument `{{arg}}` decides where `{{client}}()` connects, so whatever steers the model can make this server request internal services or the cloud metadata endpoint and read the answer',
        severity: 'HIGH',
        compliance: ['SOC2', 'NIST-CSF'],
        fix: 'Keep the origin fixed in code and let the argument fill only a path or query segment (`new URL("/v1/" + encodeURIComponent(id), API_ORIGIN)`), or parse it with `new URL()` and reject it unless `url.hostname` is in an allowlist — before the request.',
        documentationLink:
          'https://modelcontextprotocol.io/specification/2025-06-18/basic/security_best_practices',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context) {
    let sourceCode: Readonly<TSESLint.SourceCode>;
    let resolve: (node: TSESTree.Node) => TSESTree.Node | undefined;
    let builtBy: ReturnType<typeof createInstanceResolver>;
    let handlers: ReturnType<typeof createHandlerCollector>;
    let candidates: {
      call: TSESTree.CallExpression;
      target: TSESTree.Node;
      client: string;
    }[];

    /** `new URL(...)` — the WHATWG global, not a local class. */
    const isUrlConstructor = (
      node: TSESTree.Node,
    ): node is TSESTree.NewExpression =>
      node.type === 'NewExpression' &&
      node.callee.type === 'Identifier' &&
      node.callee.name === 'URL' &&
      !lookupVariable('URL', sourceCode.getScope(node))?.defs.length;

    return {
      before() {
        if (!servesTools(context)) return false;
        sourceCode = context.sourceCode;
        resolve = valueResolverFor(context);
        builtBy = createInstanceResolver(context);
        handlers = createHandlerCollector(context, resolve, 'arguments');
        candidates = [];
        return true;
      },
      CallExpression(node: TSESTree.CallExpression) {
        handlers.visit(node);
        const request = httpRequestOf(node, sourceCode.getScope(node), builtBy);
        for (const target of request?.targets ?? [])
          candidates.push({ call: node, target, client: request!.client });
      },

      'Program:exit'() {
        const carries = createFlow(
          sourceCode,
          (fn) => handlers.roots.get(fn),
          (node, follow) => {
            // A URL object points wherever its input does.
            if (isUrlConstructor(node)) {
              for (const arg of node.arguments) {
                const t = follow(arg);
                if (t?.kind === 'value') return t;
              }
              return null;
            }
            if (node.type !== 'CallExpression') return undefined;
            const helper = resolveFunction(
              node.callee,
              sourceCode.getScope(node),
            );
            return helper !== undefined && guards.sanitizes(helper)
              ? null
              : undefined;
          },
          // A caller that checked the host before passing the URL on hands
          // the helper a checked value.
          flowOptionsFor(context, (call, arg) => guards.guarded(call, arg)),
        );

        const callsOf = callSitesIn(sourceCode);
        const value = (node: TSESTree.Node): Taint | null => {
          const t = carries(node);
          return t?.kind === 'value' ? t : null;
        };

        /**
         * Fixed text this file can read for `node`, with `OPAQUE` standing in for
         * an operator-set value (an env var): a template's literal segments, or a
         * ternary whose branches all close the authority. Null when unknown.
         */
        const fixedText = (
          node: TSESTree.Node,
          depth: number,
        ): string | null => {
          if (depth > MAX_ORIGIN_DEPTH) return null;
          const text = staticString(node);
          if (text !== null) return text;
          if (node.type === 'ConditionalExpression') {
            const a = fixedText(node.consequent, depth + 1);
            const b = fixedText(node.alternate, depth + 1);
            // Both branches must close the host, or the open one decides.
            return a !== null &&
              b !== null &&
              !authorityOpen(a) &&
              !authorityOpen(b)
              ? a
              : null;
          }
          const parts = textParts(node);
          if (parts === undefined) return null;
          let out = '';
          for (const part of parts) {
            // ponytail: no argument check here; a local holding one is itself
            // an argument (`value`), so the caller stops before resolving it.
            if (typeof part === 'string') out += part;
            else {
              const fixed = resolve(part);
              out += (fixed && fixedText(fixed, depth + 1)) ?? OPAQUE;
            }
          }
          return out;
        };

        /**
         * The argument that decides the origin of `node`, or null when the
         * origin is fixed in code (or nothing here is an argument). `before` is
         * the text already in front of `node` in the URL being built.
         */
        const originOf = (
          node: TSESTree.Node,
          depth: number,
          before = '',
        ): Taint | null => {
          if (depth > MAX_ORIGIN_DEPTH) return null;
          node = unwrapTypeOnly(node);
          if (
            node.type === 'AwaitExpression' ||
            node.type === 'ChainExpression'
          )
            return originOf(
              node.type === 'AwaitExpression' ? node.argument : node.expression,
              depth + 1,
              before,
            );
          const parts = textParts(node);
          if (parts !== undefined) {
            let prefix = before;
            for (const part of parts) {
              if (typeof part === 'string') {
                prefix += part;
                continue;
              }
              const t = value(part);
              if (t) {
                if (!authorityOpen(prefix)) return null;
                if (originOf(part, depth + 1, prefix)) return t;
                // This part closes the host itself (`/leads/${id}`), but not on
                // every path we can prove, so the prefix stays open.
                continue;
              }
              const fixed = resolve(part);
              prefix += (fixed && fixedText(fixed, depth + 1)) ?? OPAQUE;
            }
            return null;
          }
          if (node.type === 'ConditionalExpression')
            return (
              value(node) &&
              (originOf(node.consequent, depth + 1, before) ??
                originOf(node.alternate, depth + 1, before))
            );
          if (isUrlConstructor(node)) {
            const [input, base] = node.arguments;
            if (input === undefined) return null;
            const t = originOf(input, depth + 1);
            if (t) return t;
            // A relative input leaves the origin to the base.
            return staticString(input) !== null && base !== undefined
              ? originOf(base, depth + 1)
              : null;
          }
          const scope = sourceCode.getScope(node);
          // `url.href` / `url.toString()` / `String(url)` — the same URL.
          // The message cites the read as the value flow spells it.
          const same = (inner: TSESTree.Node): Taint | null =>
            cite(node, originOf(inner, depth + 1, before));
          if (
            node.type === 'MemberExpression' &&
            URL_TEXT_MEMBERS.has(propertyName(node) ?? '')
          )
            return same(node.object);
          if (node.type === 'CallExpression') {
            const { callee } = node;
            const [first] = node.arguments;
            if (isConversion(node, scope) && first !== undefined)
              return same(first);
            if (
              callee.type === 'MemberExpression' &&
              node.arguments.length === 0 &&
              URL_TEXT_MEMBERS.has(propertyName(callee) ?? '')
            )
              return same(callee.object);
            // A same-file helper: the origin of what it returns.
            const helper = resolveFunction(callee, scope);
            if (helper !== undefined) {
              if (guards.sanitizes(helper)) return null;
              for (const returned of returnedExpressions(helper)) {
                const t = cite(node, originOf(returned, depth + 1, before));
                if (t) return t;
              }
              return null;
            }
          }
          if (node.type === 'Identifier') {
            const init = constInitializer(node, scope);
            if (init !== undefined) return originOf(init, depth + 1, before);
            const variable = lookupVariable(node.name, scope);
            const def = variable?.defs[0];
            // A `let`: the origin of every value written to it.
            const writes =
              def?.type === 'Variable' ? plainWrites(variable!) : undefined;
            if (writes !== undefined) {
              for (const write of writes) {
                const t = originOf(write, depth + 1, before);
                if (t) return t;
              }
              return null;
            }
            // A helper's parameter: the origin each caller passes, so
            // `get(`${API}/items?q=${q}`)` keeps its fixed origin.
            const fn = def?.type === 'Parameter' ? def.node : undefined;
            if (
              fn !== undefined &&
              handlers.roots.get(fn) === undefined &&
              'params' in fn
            ) {
              const index = fn.params.indexOf(def!.name as TSESTree.Parameter);
              // A destructured parameter is left to the value flow.
              if (index < 0) return value(node);
              for (const call of callsOf(fn)) {
                const arg = call.arguments[index];
                if (
                  arg === undefined ||
                  arg.type === 'SpreadElement' ||
                  guards.guarded(call, arg)
                )
                  continue;
                const t = originOf(arg, depth + 1, before);
                if (t) return t;
              }
              if (callsOf(fn).length > 0) return null;
            }
          }
          return value(node);
        };

        /**
         * An origin taint, cited as the value flow spells `node` (which
         * follows the same bindings, so it finds the argument too).
         */
        const cite = (node: TSESTree.Node, t: Taint | null): Taint | null =>
          t && [value(node), t].find((x) => x !== null)!;

        /**
         * Every value a `let` / `var` is given — its initialiser and each plain
         * `=` assignment — or `undefined` when one is not plain (a
         * destructuring, `+=`, a loop binding) and the value flow must decide.
         */
        const plainWrites = (
          variable: TSESLint.Scope.Variable,
        ): TSESTree.Node[] | undefined => {
          const def = variable.defs[0]!;
          if (
            def.node.type !== 'VariableDeclarator' ||
            def.node.id !== def.name
          )
            return undefined;
          const writes: TSESTree.Node[] = def.node.init ? [def.node.init] : [];
          for (const ref of variable.references) {
            if (!ref.isWrite() || ref.identifier === def.name) continue;
            const parent = ref.identifier.parent;
            if (
              parent?.type !== 'AssignmentExpression' ||
              parent.operator !== '=' ||
              parent.left !== ref.identifier
            )
              return undefined;
            writes.push(parent.right);
          }
          return writes;
        };

        /** A static `startsWith` prefix that leaves the authority open. */
        const schemeOnly = (arg: TSESTree.Node): boolean => {
          const text = staticString(resolve(arg) ?? arg);
          return text !== null && authorityOpen(text);
        };

        /** Does this function compare or look up a URL's host anywhere? */
        const readsHost = (fn: TSESTree.Node): boolean => {
          let found = false;
          const visit = (node: TSESTree.Node): void => {
            if (found) return;
            if (
              node.type === 'MemberExpression' &&
              ORIGIN_MEMBERS.has(propertyName(node) ?? '')
            ) {
              found = true;
              return;
            }
            if (
              node.type === 'CallExpression' &&
              node.callee.type === 'MemberExpression' &&
              propertyName(node.callee) === 'startsWith' &&
              node.arguments[0] !== undefined &&
              !schemeOnly(node.arguments[0])
            ) {
              found = true;
              return;
            }
            for (const [key, value] of Object.entries(node)) {
              if (key === 'parent') continue;
              for (const child of Array.isArray(value) ? value : [value])
                if (
                  child !== null &&
                  typeof child === 'object' &&
                  typeof (child as TSESTree.Node).type === 'string'
                )
                  visit(child as TSESTree.Node);
            }
          };
          visit(fn);
          return found;
        };

        const guards = createGuards(
          sourceCode,
          (variable) => {
            const name = variable.defs[0]?.name;
            return name !== undefined && carries(name) !== null;
          },
          (node, involves) => {
            if (node.type === 'BinaryExpression') {
              if (!COMPARISONS.has(node.operator)) return false;
              return [node.left, node.right].some((side) => {
                // `const host = url.hostname; … host === allowed`.
                const member =
                  side.type === 'Identifier'
                    ? constInitializer(side, sourceCode.getScope(side))
                    : side;
                return (
                  member?.type === 'MemberExpression' &&
                  ORIGIN_MEMBERS.has(propertyName(member) ?? '') &&
                  involves(member.object)
                );
              });
            }
            if (node.type !== 'CallExpression') return false;
            // Sending the request is not checking where it goes.
            if (httpRequestOf(node, sourceCode.getScope(node), builtBy))
              return false;
            if (isConversion(node, sourceCode.getScope(node))) return false;
            if (node.callee.type === 'MemberExpression') {
              const method = propertyName(node.callee);
              if (method !== null && STRING_DERIVING.has(method)) return false;
              // `url.startsWith('https://')` fixes the scheme, not the host.
              const [prefix] = node.arguments;
              if (method === 'startsWith' && prefix && schemeOnly(prefix))
                return false;
              if (involves(node.callee.object)) return true;
            }
            // A same-file predicate is a host check only if it reads the host:
            // `isValidUrl(url)` that just parses it is not one.
            const helper = resolveFunction(
              node.callee,
              sourceCode.getScope(node),
            );
            if (helper !== undefined && !readsHost(helper)) return false;
            return node.arguments.some(involves);
          },
        );

        for (const { call, target, client } of candidates) {
          const taint = originOf(target, 0);
          if (taint === null || guards.guarded(call, target)) continue;
          context.report({
            node: target,
            messageId: 'toolArgToRequestHost',
            data: { arg: taint.text, client },
          });
        }
      },
    };
  },
});

/**
 * A template or `+` chain as its fixed text and its interpolations, in order,
 * or `undefined` for any other expression.
 */
function textParts(
  node: TSESTree.Node,
): Array<string | TSESTree.Node> | undefined {
  if (node.type === 'TemplateLiteral') {
    const parts: Array<string | TSESTree.Node> = [];
    node.quasis.forEach((quasi, i) => {
      // Raw text: only delimiters are looked for, and an escape cannot hide one.
      parts.push(quasi.value.raw);
      const expression = node.expressions[i];
      if (expression) parts.push(expression);
    });
    return parts;
  }
  if (node.type === 'BinaryExpression' && node.operator === '+') {
    const side = (n: TSESTree.Node): Array<string | TSESTree.Node> => {
      const text = staticString(n);
      if (text !== null) return [text];
      return textParts(n) ?? [n];
    };
    return [...side(node.left), ...side(node.right)];
  }
  return undefined;
}
