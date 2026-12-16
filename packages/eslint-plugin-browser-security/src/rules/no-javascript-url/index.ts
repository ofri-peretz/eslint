/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-javascript-url
 *
 * Disallows `javascript:` URLs, which run script when followed and are the
 * classic XSS sink that a `script-src` policy without `'unsafe-inline'` blocks.
 *
 * CWE-79: Improper Neutralization of Input During Web Page Generation
 *
 * ## Detection method: structural-api
 *
 * A statically-known string that the browser resolves to the `javascript:`
 * scheme, in a navigation position: a JSX `href` / `src` / `action` /
 * `formAction` / `to` attribute, an assignment to `.href` / `.src` / `.action` /
 * `.formAction` / `location`, `location.assign()` / `location.replace()`,
 * `window.open()`, or `setAttribute()` of one of those names.
 *
 * The browser strips tab and newline characters anywhere in a URL and leading
 * control characters and spaces, and the scheme is case-insensitive, so
 * `" JaVa\nScRiPt:alert(1)"` is the same sink. The test normalises first.
 * Dynamic values are not reported: whether they are attacker-steered is the
 * data-flow question `no-unvalidated-deeplinks` owns.
 *
 * @see https://cwe.mitre.org/data/definitions/79.html
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
  staticString,
} from '@interlace/eslint-devkit';

type MessageIds = 'javascriptUrl';
type RuleOptions = [];

/**
 * @protocol-constant HTML and SVG attributes the browser parses as a URL; a fixed platform list, not vocabulary a project extends.
 */
const URL_ATTRIBUTES = new Set([
  'href',
  'src',
  'action',
  'formaction',
  'to',
  'xlinkhref',
  'xlink:href',
]);
/**
 * @protocol-constant DOM properties that navigate or load a URL; fixed by the platform, not a project vocabulary.
 */
const URL_PROPERTIES = new Set([
  'href',
  'src',
  'action',
  'formAction',
  'location',
]);
/**
 * @protocol-constant The global names that alias the window object in a browser; fixed by the platform.
 */
const WINDOWS = new Set(['window', 'self', 'globalThis', 'top', 'parent']);

/** `location`, `window.location`, `document.location` — not `str.replace(...)`. */
function isLocation(node: TSESTree.Node): boolean {
  if (node.type === AST_NODE_TYPES.Identifier) return node.name === 'location';
  return (
    node.type === AST_NODE_TYPES.MemberExpression &&
    propertyName(node) === 'location'
  );
}

/** Does the browser resolve this string to the `javascript:` scheme? */
export function isJavascriptUrl(value: string): boolean {
  let start = 0;
  while (start < value.length && value.charCodeAt(start) <= 0x20) start++;
  const cleaned = value.slice(start).replace(/[\t\n\r]/g, '');
  return /^javascript:/i.test(cleaned);
}

export const noJavascriptUrl = createRule<RuleOptions, MessageIds>({
  name: 'no-javascript-url',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-browser-security/docs/rules/no-javascript-url.md',
      description: 'Disallow javascript: URLs',
      cwe: 'CWE-79',
      cvss: 6.1,
      confidence: 'high',
    },
    messages: {
      javascriptUrl: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'javascript: URL (CWE-79)',
        cwe: 'CWE-79',
        cvss: 6.1,
        description:
          'A javascript: URL runs script when it is followed. It is blocked by any Content-Security-Policy without unsafe-inline, so it also breaks the day the policy is tightened.',
        severity: 'MEDIUM',
        fix: 'Use an event handler (onClick) or a <button>, and keep href for real navigation.',
        documentationLink:
          'https://developer.mozilla.org/en-US/docs/Web/Security/Practical_implementation_guides/CSP',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const check = (node: TSESTree.Node): void => {
      const text = staticString(node);
      if (text !== null && isJavascriptUrl(text)) {
        context.report({ node, messageId: 'javascriptUrl' });
      }
    };

    return {
      JSXAttribute(node: TSESTree.JSXAttribute) {
        if (!URL_ATTRIBUTES.has(jsxName(node).toLowerCase())) return;
        const value = node.value;
        if (value?.type === AST_NODE_TYPES.JSXExpressionContainer) {
          if (value.expression.type !== AST_NODE_TYPES.JSXEmptyExpression) {
            check(value.expression);
          }
        } else if (value?.type === AST_NODE_TYPES.Literal) {
          check(value);
        }
      },
      AssignmentExpression(node: TSESTree.AssignmentExpression) {
        if (node.operator !== '=') return;
        const left = node.left;
        if (
          left.type === AST_NODE_TYPES.Identifier &&
          left.name === 'location'
        ) {
          check(node.right);
        } else if (
          left.type === AST_NODE_TYPES.MemberExpression &&
          URL_PROPERTIES.has(propertyName(left) ?? '')
        ) {
          check(node.right);
        }
      },
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (callee.type !== AST_NODE_TYPES.MemberExpression) {
          if (
            callee.type === AST_NODE_TYPES.Identifier &&
            callee.name === 'open'
          ) {
            check(node.arguments[0]);
          }
          return;
        }
        const method = propertyName(callee);
        if (method === 'setAttribute') {
          const name = staticString(node.arguments[0])?.toLowerCase();
          if (name !== undefined && URL_ATTRIBUTES.has(name))
            check(node.arguments[1]);
        } else if (
          (method === 'assign' || method === 'replace') &&
          isLocation(callee.object)
        ) {
          check(node.arguments[0]);
        } else if (
          method === 'open' &&
          callee.object.type === AST_NODE_TYPES.Identifier &&
          WINDOWS.has(callee.object.name)
        ) {
          check(node.arguments[0]);
        }
      },
    };
  },
});

function jsxName(node: TSESTree.JSXAttribute): string {
  return node.name.type === AST_NODE_TYPES.JSXIdentifier
    ? node.name.name
    : `${node.name.namespace.name}:${node.name.name.name}`;
}
