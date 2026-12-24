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
 * `dompurify` or `isomorphic-dompurify` package (default import, named import,
 * `require`, or an instance made by `createDOMPurify(window)`), so a method
 * that merely shares the name is never read. The configuration is the options
 * object literal, or a `const` initialised with one. Reported:
 *
 * - `ALLOW_UNKNOWN_PROTOCOLS: true`
 * - `SANITIZE_DOM: false`
 * - `ADD_TAGS` / `ALLOWED_TAGS` listing script, iframe, object, embed or base
 * - `ADD_ATTR` / `ALLOWED_ATTR` listing an `on*` handler or `srcdoc`
 * - `ALLOWED_URI_REGEXP` set to a regular expression literal that accepts
 *   `javascript:alert(1)`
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
type RuleOptions = [];

const DOMPURIFY_MODULES = new Set(['dompurify', 'isomorphic-dompurify']);
const CONFIG_ARGUMENT: Record<string, number> = { sanitize: 1, setConfig: 0 };
/**
 * @protocol-constant the HTML elements that execute or embed content are a fixed part of the HTML spec, not a project vocabulary.
 */
const DANGEROUS_TAGS = new Set(['script', 'iframe', 'object', 'embed', 'base']);

function listed(node: TSESTree.Node): string[] {
  if (node.type !== AST_NODE_TYPES.ArrayExpression) return [];
  return node.elements.flatMap((element) => {
    const text = staticString(element);
    return text === null ? [] : [text.toLowerCase()];
  });
}

/** The ways an option can switch protection off; `null` when it does not. */
function problemWith(option: string, value: TSESTree.Node): string | null {
  switch (option) {
    case 'ALLOW_UNKNOWN_PROTOCOLS':
      return value.type === AST_NODE_TYPES.Literal && value.value === true
        ? 'ALLOW_UNKNOWN_PROTOCOLS: true'
        : null;
    case 'SANITIZE_DOM':
      return value.type === AST_NODE_TYPES.Literal && value.value === false
        ? 'SANITIZE_DOM: false'
        : null;
    case 'ADD_TAGS':
    case 'ALLOWED_TAGS': {
      const tag = listed(value).find((t) => DANGEROUS_TAGS.has(t));
      return tag === undefined ? null : `${option} with <${tag}>`;
    }
    case 'ADD_ATTR':
    case 'ALLOWED_ATTR': {
      const attr = listed(value).find(
        (a) => /^on[a-z]+$/.test(a) || a === 'srcdoc',
      );
      return attr === undefined ? null : `${option} with ${attr}`;
    }
    case 'ALLOWED_URI_REGEXP': {
      if (
        value.type !== AST_NODE_TYPES.Literal ||
        !('regex' in value) ||
        !value.regex
      ) {
        return null;
      }
      try {
        const pattern = new RegExp(value.regex.pattern, value.regex.flags);
        pattern.lastIndex = 0;
        return pattern.test('javascript:alert(1)')
          ? 'ALLOWED_URI_REGEXP accepts javascript:'
          : null;
      } catch {
        return null;
      }
    }
    default:
      return null;
  }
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
        severity: 'HIGH',
        fix: 'Remove the option and rely on the defaults; if some markup must be kept, allow it by tag and attribute without script, event handlers or unknown protocols.',
        documentationLink:
          'https://github.com/cure53/DOMPurify#can-i-configure-dompurify',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** Does this expression come from the DOMPurify package (root or instance)? */
    function isPurifier(
      node: TSESTree.Node,
      scope: TSESLint.Scope.Scope,
    ): boolean {
      const binding = resolveModuleBinding(node, scope);
      if (binding !== undefined) {
        return (
          DOMPURIFY_MODULES.has(binding.module) && binding.path.length === 0
        );
      }
      // `const purify = createDOMPurify(window)` / `DOMPurify(window)`
      if (node.type !== AST_NODE_TYPES.Identifier) return false;
      for (let s: TSESLint.Scope.Scope | null = scope; s; s = s.upper) {
        const variable = s.variables.find((v) => v.name === node.name);
        if (variable === undefined) continue;
        const init =
          variable.defs[0]?.node.type === AST_NODE_TYPES.VariableDeclarator
            ? variable.defs[0].node.init
            : null;
        if (init?.type !== AST_NODE_TYPES.CallExpression) return false;
        const factory = resolveModuleBinding(init.callee, scope);
        return (
          factory !== undefined &&
          DOMPURIFY_MODULES.has(factory.module) &&
          factory.path.length === 0
        );
      }
      return false;
    }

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
        let method: string | null = null;
        let scope: TSESLint.Scope.Scope | null = null;
        if (callee.type === AST_NODE_TYPES.MemberExpression) {
          method = propertyName(callee);
          if (method === null || !(method in CONFIG_ARGUMENT)) return;
          scope = context.sourceCode.getScope(node);
          if (!isPurifier(callee.object, scope)) return;
        } else {
          // `import { sanitize } from 'dompurify'`
          scope = context.sourceCode.getScope(node);
          const binding = resolveModuleBinding(callee, scope);
          if (
            binding === undefined ||
            !DOMPURIFY_MODULES.has(binding.module) ||
            binding.path.length !== 1
          ) {
            return;
          }
          method = binding.path[0] as string;
          if (!(method in CONFIG_ARGUMENT)) return;
        }

        const config = configObject(
          node.arguments[CONFIG_ARGUMENT[method] as number],
          scope,
        );
        if (config === null) return;
        for (const property of config.properties) {
          if (property.type !== AST_NODE_TYPES.Property) continue;
          const option = objectKeyName(property);
          if (option === null) continue;
          const problem = problemWith(option, property.value);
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
