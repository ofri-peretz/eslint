/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unsafe-dompurify-config
 *
 * Disallows a DOMPurify configuration that switches its protection off.
 * DOMPurify is safe with its defaults; each option below hands the
 * attacker back a way to run script, so the sanitizer is still called and
 * the page is still injectable.
 *
 * CWE-79: Improper Neutralization of Input During Web Page Generation
 *
 * ## Detection method: structural-api
 *
 * The callee is `sanitize` or `setConfig` on a value that comes from the
 * `dompurify` or `isomorphic-dompurify` package: an import, a `require`, an
 * instance made by calling the package with a window, or a variable or
 * destructured name assigned once from any of those. A method that merely
 * shares the name is never read. The configuration is the options object
 * literal, or a `const` initialised with one. Reported:
 *
 * - `ALLOW_UNKNOWN_PROTOCOLS: true`, `SANITIZE_DOM: false`, `SAFE_FOR_XML: false`
 * - `ADD_TAGS` / `ALLOWED_TAGS` listing script, iframe, object, embed, base,
 *   meta or link
 * - `ADD_ATTR` / `ALLOWED_ATTR` listing an `on*` handler or `srcdoc`
 * - `ADD_URI_SAFE_ATTR` listing an attribute that carries a URL
 * - `ALLOWED_URI_REGEXP` set to a regular expression literal that accepts
 *   `javascript:alert(1)` or is not anchored with `^`
 *
 * With `strict: true`, also: the form, style, SVG and MathML tags that
 * DOMPurify allows by default, `WHOLE_DOCUMENT: true` and
 * `RETURN_TRUSTED_TYPE: false`.
 *
 * No type information is needed: the origin of a value is read from the
 * declarations in the file.
 *
 * @see https://github.com/cure53/DOMPurify#can-i-configure-dompurify
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  objectKeyName,
  propertyName,
  resolveModuleBinding,
  staticString,
} from '@interlace/eslint-devkit';

type MessageIds = 'unsafeConfig';
type RuleOptions = [{ strict?: boolean }?];

const DOMPURIFY_MODULES = new Set(['dompurify', 'isomorphic-dompurify']);
/** The config argument's position, per method that takes one. */
const CONFIG_ARGUMENT = new Map([
  ['sanitize', 1],
  ['setConfig', 0],
]);
/**
 * @protocol-constant the HTML elements that execute or embed content are a fixed part of the HTML spec, not a project vocabulary.
 */
const DANGEROUS_TAGS = new Set([
  'script',
  'iframe',
  'object',
  'embed',
  'base',
  'meta',
  'link',
]);
/**
 * @protocol-constant tags in DOMPurify's own default allow-list: listing them widens nothing, so only `strict` reports them.
 */
const STRICT_TAGS = new Set([
  'form',
  'input',
  'textarea',
  'select',
  'style',
  'svg',
  'math',
]);
/**
 * @protocol-constant the HTML and SVG attributes whose value is a URL.
 */
const URI_ATTRIBUTES = new Set([
  'href',
  'src',
  'action',
  'formaction',
  'xlink:href',
  'data',
]);

function listed(node: TSESTree.Node): string[] {
  if (node.type !== AST_NODE_TYPES.ArrayExpression) return [];
  return node.elements.flatMap((element) => {
    const text = staticString(element);
    return text === null ? [] : [text.toLowerCase()];
  });
}

/** The top-level `|` branches of a regular expression source. */
function alternatives(pattern: string): string[] {
  const branches: string[] = [];
  let depth = 0;
  let inClass = false;
  let start = 0;
  for (let i = 0; i < pattern.length; i += 1) {
    const char = pattern[i];
    if (char === '\\') i += 1;
    else if (inClass) inClass = char !== ']';
    else if (char === '[') inClass = true;
    else if (char === '(') depth += 1;
    else if (char === ')') depth -= 1;
    else if (char === '|' && depth === 0) {
      branches.push(pattern.slice(start, i));
      start = i + 1;
    }
  }
  branches.push(pattern.slice(start));
  return branches;
}

/** The body of the group that opens `branch`, and what follows the group. */
function leadingGroup(branch: string): [string, string] | null {
  const open = /^\((?:\?:|\?<[A-Za-z_$][\w$]*>|(?!\?))/.exec(branch);
  if (open === null) return null;
  let depth = 1;
  let inClass = false;
  let i = open[0].length;
  for (; depth > 0; i += 1) {
    const char = branch[i];
    if (char === '\\') i += 1;
    else if (inClass) inClass = char !== ']';
    else if (char === '[') inClass = true;
    else if (char === '(') depth += 1;
    else if (char === ')') depth -= 1;
  }
  return [branch.slice(open[0].length, i - 1), branch.slice(i)];
}

/** Can the expression only match from the start of the URL? */
function isAnchored(pattern: string): boolean {
  return alternatives(pattern).every((branch) => {
    if (branch.startsWith('^')) return true;
    const group = leadingGroup(branch);
    // An optional group (`(^a)?b`) anchors nothing.
    return (
      group !== null && !/^(?:[?*]|\{0)/.test(group[1]) && isAnchored(group[0])
    );
  });
}

function uriRegexpProblem(value: TSESTree.Node): string | null {
  if (value.type !== AST_NODE_TYPES.Literal || !('regex' in value)) return null;
  // `value.value` is null for a literal this engine cannot compile.
  // A copy, so a `g` flag leaves no `lastIndex` behind on the AST.
  if (
    value.value instanceof RegExp &&
    new RegExp(value.value).test('javascript:alert(1)')
  ) {
    return 'ALLOWED_URI_REGEXP accepts javascript:';
  }
  return isAnchored(value.regex.pattern)
    ? null
    : 'an ALLOWED_URI_REGEXP that is not anchored with ^';
}

const isLiteral = (node: TSESTree.Node, expected: boolean): boolean =>
  node.type === AST_NODE_TYPES.Literal && node.value === expected;

/** The ways an option can switch protection off; `null` when it does not. */
function problemWith(
  option: string,
  value: TSESTree.Node,
  strict: boolean,
): string | null {
  switch (option) {
    case 'ALLOW_UNKNOWN_PROTOCOLS':
      return isLiteral(value, true) ? `${option}: true` : null;
    case 'SANITIZE_DOM':
    case 'SAFE_FOR_XML':
      return isLiteral(value, false) ? `${option}: false` : null;
    case 'WHOLE_DOCUMENT':
      return strict && isLiteral(value, true) ? `${option}: true` : null;
    case 'RETURN_TRUSTED_TYPE':
      return strict && isLiteral(value, false) ? `${option}: false` : null;
    case 'ADD_TAGS':
    case 'ALLOWED_TAGS': {
      const tag = listed(value).find(
        (t) => DANGEROUS_TAGS.has(t) || (strict && STRICT_TAGS.has(t)),
      );
      return tag === undefined ? null : `${option} with <${tag}>`;
    }
    case 'ADD_ATTR':
    case 'ALLOWED_ATTR': {
      const attr = listed(value).find(
        (a) => /^on[a-z]/.test(a) || a === 'srcdoc',
      );
      return attr === undefined ? null : `${option} with ${attr}`;
    }
    case 'ADD_URI_SAFE_ATTR': {
      const attr = listed(value).find((a) => URI_ATTRIBUTES.has(a));
      return attr === undefined ? null : `${option} with ${attr}`;
    }
    case 'ALLOWED_URI_REGEXP':
      return uriRegexpProblem(value);
    default:
      return null;
  }
}

function findVariable(
  name: string,
  scope: TSESLint.Scope.Scope,
): TSESLint.Scope.Variable | undefined {
  for (let s: TSESLint.Scope.Scope | null = scope; s; s = s.upper) {
    const variable = s.variables.find((v) => v.name === name);
    if (variable !== undefined) return variable;
  }
  return undefined;
}

/**
 * The path from a DOMPurify instance to this expression: `[]` for the purifier
 * itself, `['sanitize']` for its method, `null` when the origin is not proven.
 */
function purifierPath(
  node: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
  seen = new Set<TSESLint.Scope.Variable>(),
): string[] | null {
  const binding = resolveModuleBinding(node, scope);
  if (binding !== undefined) {
    return DOMPURIFY_MODULES.has(binding.module) ? binding.path : null;
  }
  switch (node.type) {
    case AST_NODE_TYPES.TSNonNullExpression:
    case AST_NODE_TYPES.ChainExpression:
      return purifierPath(node.expression, scope, seen);
    // `createDOMPurify(window)`: calling the package makes another purifier.
    case AST_NODE_TYPES.CallExpression:
    case AST_NODE_TYPES.NewExpression:
      return purifierPath(node.callee, scope, seen)?.length === 0 ? [] : null;
    case AST_NODE_TYPES.MemberExpression: {
      const name = propertyName(node);
      const base = purifierPath(node.object, scope, seen);
      return base === null || name === null ? null : [...base, name];
    }
    case AST_NODE_TYPES.Identifier:
      return variablePath(node.name, scope, seen);
    default:
      return null;
  }
}

/** `purifierPath` for a name declared once and given one value. */
function variablePath(
  name: string,
  scope: TSESLint.Scope.Scope,
  seen: Set<TSESLint.Scope.Variable>,
): string[] | null {
  const variable = findVariable(name, scope);
  const def = variable?.defs[0];
  if (
    variable === undefined ||
    seen.has(variable) ||
    variable.defs.length !== 1 ||
    def?.node.type !== AST_NODE_TYPES.VariableDeclarator
  ) {
    return null;
  }
  seen.add(variable);
  const { id, init } = def.node;
  // `const p = x` has no other write; `let p; p = x` has exactly one.
  const writes = variable.references.filter((r) => r.isWrite() && !r.init);
  if (writes.length !== (init ? 0 : 1)) return null;
  const source = init ?? (writes[0]?.writeExpr as TSESTree.Node | undefined);
  if (!source) return null;
  const base = purifierPath(source, variable.scope, seen);
  if (base === null || id.type === AST_NODE_TYPES.Identifier) return base;
  if (id.type !== AST_NODE_TYPES.ObjectPattern) return null;
  // `const { sanitize: clean } = createDOMPurify(window)`
  for (const property of id.properties) {
    if (
      property.type === AST_NODE_TYPES.Property &&
      property.value.type === AST_NODE_TYPES.Identifier &&
      property.value.name === name
    ) {
      const key = objectKeyName(property);
      return key === null ? null : [...base, key];
    }
  }
  return null;
}

export const noUnsafeDompurifyConfig = createRule<RuleOptions, MessageIds>({
  name: 'no-unsafe-dompurify-config',
  skipTestFiles: true,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-browser-security/docs/rules/no-unsafe-dompurify-config.md',
      description:
        'Disallow a DOMPurify configuration that re-enables script, event handlers or javascript: URLs',
      cwe: 'CWE-79',
      cvss: 6.1,
      confidence: 'high',
    },
    messages: {
      unsafeConfig: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Unsafe DOMPurify configuration (CWE-79)',
        cwe: 'CWE-79',
        cvss: 6.1,
        description:
          'DOMPurify is configured with {{problem}}, which lets script run through the sanitizer.',
        severity: 'MEDIUM',
        fix: 'Remove the option and rely on the defaults; if some markup must be kept, allow it by tag and attribute without script, event handlers or unknown protocols.',
        documentationLink:
          'https://github.com/cure53/DOMPurify#can-i-configure-dompurify',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          strict: {
            type: 'boolean',
            default: false,
            description:
              'Also report form, style, SVG and MathML tags, WHOLE_DOCUMENT: true and RETURN_TRUSTED_TYPE: false',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ strict: false }],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** The options object literal, directly or through one `const`. */
    function configObject(
      node: TSESTree.Node | undefined,
      scope: TSESLint.Scope.Scope,
    ): TSESTree.ObjectExpression | null {
      if (node === undefined) return null;
      if (node.type === AST_NODE_TYPES.ObjectExpression) return node;
      if (node.type !== AST_NODE_TYPES.Identifier) return null;
      for (let s: TSESLint.Scope.Scope | null = scope; s; s = s.upper) {
        const variable = s.variables.find((v) => v.name === node.name);
        if (variable === undefined) continue;
        const def = variable.defs[0];
        if (
          variable.defs.length !== 1 ||
          def?.node.type !== AST_NODE_TYPES.VariableDeclarator ||
          def.node.init?.type !== AST_NODE_TYPES.ObjectExpression ||
          variable.references.some((ref) => ref.isWrite() && !ref.init)
        ) {
          return null;
        }
        return def.node.init;
      }
      return null;
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        // Cheap exit: a member call by another name needs no scope lookup.
        if (
          callee.type === AST_NODE_TYPES.MemberExpression &&
          !CONFIG_ARGUMENT.has(propertyName(callee) ?? '')
        ) {
          return;
        }
        const scope = context.sourceCode.getScope(node);
        const path = purifierPath(callee, scope);
        if (path?.length !== 1) return;
        const position = CONFIG_ARGUMENT.get(path[0] as string);
        if (position === undefined) return;

        const config = configObject(node.arguments[position], scope);
        if (config === null) return;
        const strict = context.options[0]?.strict === true;
        for (const property of config.properties) {
          if (property.type !== AST_NODE_TYPES.Property) continue;
          const option = objectKeyName(property);
          if (option === null) continue;
          const problem = problemWith(option, property.value, strict);
          if (problem !== null) {
            context.report({
              node: property,
              messageId: 'unsafeConfig',
              data: { problem },
            });
          }
        }
      },
    };
  },
});
