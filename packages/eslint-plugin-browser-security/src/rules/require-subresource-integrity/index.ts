/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: require-subresource-integrity
 *
 * Requires an `integrity` attribute on a script or stylesheet loaded from
 * another origin. Without it the page runs whatever the third-party host
 * serves today, so a compromised CDN becomes a compromised page.
 *
 * CWE-353: Missing Support for Integrity Check
 *
 * ## Detection method: structural-api
 *
 * Two shapes, both with a statically known cross-origin URL (`https://host`
 * or `//host`, host not loopback):
 *
 * - JSX `<script src>` and `<link rel="stylesheet" href>` with no `integrity`
 *   attribute and no spread attribute (a spread may carry it).
 * - `const el = document.createElement('script' | 'link')` followed by
 *   `el.src = url` / `el.href = url` / `el.setAttribute('src', url)` where `el`
 *   never gets an `integrity` and never leaves the file's own control (passed
 *   to a function that is not a DOM insertion call).
 *
 * `no-invalid-sri-integrity` judges the value of an `integrity` that is there;
 * this rule judges the one that is missing.
 *
 * @see https://www.w3.org/TR/SRI/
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

type MessageIds = 'missingIntegrity';
type RuleOptions = [];

/**
 * `https://host` or `//host`, with a host that is not this machine. A cleartext
 * `http://` URL is the transport rules' finding; once it is `https`, this one
 * applies.
 */
function isCrossOriginUrl(value: string | null): boolean {
  if (value === null) return false;
  const match = /^(?:https:)?\/\/([^/?#:]+)/i.exec(value.trim());
  if (match === null) return false;
  const host = (match[1] as string).toLowerCase();
  return host !== 'localhost' && host !== '127.0.0.1' && host !== '[::1]';
}

/**
 * DOM calls that only put an element in the page; any other call may set its integrity.
 *
 * @protocol-constant these are the standard DOM node-insertion methods, a fixed web platform API rather than a vocabulary.
 */
const INSERTION_METHODS = new Set([
  'appendChild',
  'append',
  'prepend',
  'insertBefore',
  'insertAdjacentElement',
  'replaceWith',
  'before',
  'after',
]);

interface CreatedElement {
  tag: 'script' | 'link';
  /** The assignment that points the element at a URL, once it does. */
  load: TSESTree.Node | null;
  url: string | null;
  stylesheet: boolean;
  /** `integrity` was set, or the element left our sight. */
  settled: boolean;
}

export const requireSubresourceIntegrity = createRule<RuleOptions, MessageIds>({
  name: 'require-subresource-integrity',
  // A test page that loads a script from a CDN is not shipped.
  skipTestFiles: true,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-browser-security/docs/rules/require-subresource-integrity.md',
      description:
        'Require an integrity attribute on a script or stylesheet loaded from another origin',
      cwe: 'CWE-353',
      cvss: 5.3,
      confidence: 'high',
    },
    messages: {
      missingIntegrity: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Missing Subresource Integrity (CWE-353)',
        cwe: 'CWE-353',
        cvss: 5.3,
        description:
          'This script or stylesheet comes from another origin with no integrity attribute, so a compromised host changes what your page runs without anyone noticing.',
        severity: 'MEDIUM',
        fix: 'Add integrity="sha384-…" and crossorigin="anonymous" (openssl dgst -sha384 -binary FILE | openssl base64 -A), or host the file yourself.',
        documentationLink:
          'https://developer.mozilla.org/en-US/docs/Web/Security/Subresource_Integrity',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let elements: Map<TSESLint.Scope.Variable, CreatedElement>;

    function elementOf(
      node: TSESTree.Node | null | undefined,
    ): CreatedElement | undefined {
      if (node?.type !== AST_NODE_TYPES.Identifier) return undefined;
      for (
        let scope: TSESLint.Scope.Scope | null =
          context.sourceCode.getScope(node);
        scope;
        scope = scope.upper
      ) {
        const variable = scope.variables.find((v) => v.name === node.name);
        if (variable) return elements.get(variable);
      }
      return undefined;
    }

    /** Record one `name = value` on a created element. */
    function setProperty(
      element: CreatedElement,
      name: string,
      value: TSESTree.Node | null | undefined,
      at: TSESTree.Node,
    ): void {
      const text = staticString(value);
      if (name === 'integrity') {
        element.settled = true;
      } else if (name === 'rel') {
        element.stylesheet =
          text?.toLowerCase().split(/\s+/).includes('stylesheet') ?? false;
      } else if (
        (name === 'src' && element.tag === 'script') ||
        (name === 'href' && element.tag === 'link')
      ) {
        element.load = at;
        element.url = text;
      }
    }

    return {
      before() {
        elements = new Map();
      },

      JSXOpeningElement(node: TSESTree.JSXOpeningElement) {
        if (node.name.type !== AST_NODE_TYPES.JSXIdentifier) return;
        const tag = node.name.name;
        if (tag !== 'script' && tag !== 'link') return;

        const props = new Map<string, TSESTree.Node | null>();
        for (const attr of node.attributes) {
          // A spread may carry `integrity`; abstain.
          if (attr.type !== AST_NODE_TYPES.JSXAttribute) return;
          if (attr.name.type !== AST_NODE_TYPES.JSXIdentifier) continue;
          const value = attr.value;
          props.set(
            attr.name.name,
            value?.type === AST_NODE_TYPES.JSXExpressionContainer
              ? value.expression.type === AST_NODE_TYPES.JSXEmptyExpression
                ? null
                : value.expression
              : (value ?? null),
          );
        }
        if (props.has('integrity')) return;

        const urlAttr = tag === 'script' ? 'src' : 'href';
        if (!isCrossOriginUrl(staticString(props.get(urlAttr)))) return;
        if (tag === 'link') {
          const rel = staticString(props.get('rel'));
          if (!rel?.toLowerCase().split(/\s+/).includes('stylesheet')) return;
        }
        context.report({ node, messageId: 'missingIntegrity' });
      },

      VariableDeclarator(node: TSESTree.VariableDeclarator) {
        const init = node.init;
        if (
          node.id.type !== AST_NODE_TYPES.Identifier ||
          init?.type !== AST_NODE_TYPES.CallExpression ||
          init.callee.type !== AST_NODE_TYPES.MemberExpression ||
          init.callee.object.type !== AST_NODE_TYPES.Identifier ||
          init.callee.object.name !== 'document' ||
          propertyName(init.callee) !== 'createElement'
        ) {
          return;
        }
        const tag = staticString(init.arguments[0])?.toLowerCase();
        if (tag !== 'script' && tag !== 'link') return;
        const variable = context.sourceCode
          .getDeclaredVariables(node)
          .find((v) => v.name === (node.id as TSESTree.Identifier).name);
        if (variable === undefined) return;
        elements.set(variable, {
          tag,
          load: null,
          url: null,
          stylesheet: false,
          settled: false,
        });
      },

      AssignmentExpression(node: TSESTree.AssignmentExpression) {
        if (
          node.operator !== '=' ||
          node.left.type !== AST_NODE_TYPES.MemberExpression
        ) {
          return;
        }
        const element = elementOf(node.left.object);
        const name = propertyName(node.left);
        if (element !== undefined && name !== null) {
          setProperty(element, name, node.right, node);
        }
      },

      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (callee.type === AST_NODE_TYPES.MemberExpression) {
          const method = propertyName(callee);
          const receiver = elementOf(callee.object);
          if (receiver !== undefined) {
            if (method === 'setAttribute') {
              const name = staticString(node.arguments[0])?.toLowerCase();
              if (name !== undefined) {
                setProperty(receiver, name, node.arguments[1], node);
              }
            }
            return;
          }
          // `parent.appendChild(el)` only inserts; anything else may configure it.
          if (method !== null && INSERTION_METHODS.has(method)) return;
        }
        for (const argument of node.arguments) {
          const element = elementOf(argument);
          if (element !== undefined) element.settled = true;
        }
      },

      'Program:exit'() {
        for (const element of elements.values()) {
          if (
            element.settled ||
            element.load === null ||
            !isCrossOriginUrl(element.url)
          ) {
            continue;
          }
          if (element.tag === 'link' && !element.stylesheet) continue;
          context.report({ node: element.load, messageId: 'missingIntegrity' });
        }
      },
    };
  },
});
