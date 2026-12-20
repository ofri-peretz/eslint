/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: jsx-no-script-url
 * Forbid javascript: URLs in JSX
 *
 * Security: Prevents XSS attacks through javascript: protocol (CWE-79)
 * @see https://github.com/jsx-eslint/eslint-plugin-react/blob/master/docs/rules/jsx-no-script-url.md
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  formatLLMMessage,
  MessageIcons,
  staticString,
} from '@interlace/eslint-devkit';
import { createRule } from '@interlace/eslint-devkit';

type MessageIds = 'noScriptUrl';

type ComponentConfig = {
  name: string;
  props: string[];
};

type Options = {
  includeFromSettings?: boolean;
};

type RuleOptions = [ComponentConfig[]?, Options?];

// Attributes that commonly accept URLs
const URL_PROPS = new Set([
  'href',
  'src',
  'action',
  'formAction',
  'data',
  'poster',
  'background',
  // SVG's link attribute, written with its namespace
  'xlink:href',
]);

/**
 * The strings a prop value can evaluate to that the source states: a
 * literal, a template (its text up to the first placeholder is the URL's
 * scheme), or either branch of a conditional. Empty for anything dynamic.
 */
function candidateStrings(node: TSESTree.Node): string[] {
  switch (node.type) {
    case 'JSXExpressionContainer':
      return candidateStrings(node.expression);
    case 'TemplateLiteral':
      // `cooked` is null only in a tagged template, which this never is.
      return [String(node.quasis[0].value.cooked)];
    case 'ConditionalExpression':
      return [
        ...candidateStrings(node.consequent),
        ...candidateStrings(node.alternate),
      ];
    default: {
      const text = staticString(node);
      return text === null ? [] : [text];
    }
  }
}

/**
 * `settings.linkComponents`, as eslint-plugin-react defines it: a component
 * name (its `href` prop is a link), or `{ name, linkAttribute }` with one
 * attribute or a list.
 */
type LinkComponentSetting =
  string | { name: string; linkAttribute?: string | string[] };

export const jsxNoScriptUrl = createRule<RuleOptions, MessageIds>({
  name: 'jsx-no-script-url',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'], nativeEquivalent: 'react/jsx-no-script-url' },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-react-features/docs/rules/jsx-no-script-url.md',
      description: 'Forbid javascript: URLs',
      cwe: 'CWE-79',
      cvss: 9.5,
    },
    messages: {
      noScriptUrl: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'javascript: URL',
        cwe: 'CWE-79',
        description:
          'javascript: URLs are a security risk and can lead to XSS attacks',
        severity: 'CRITICAL',
        fix: 'Use an onClick handler instead or a proper href',
        documentationLink:
          'https://github.com/jsx-eslint/eslint-plugin-react/blob/master/docs/rules/jsx-no-script-url.md',
      }),
    },
    schema: [
      {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            props: { type: 'array', items: { type: 'string' } },
          },
          required: ['name', 'props'],
          additionalProperties: false,
        },
      },
      {
        type: 'object',
        properties: {
          includeFromSettings: { type: 'boolean' },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [[], {}],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>, options) {
    let componentPropsMap: Map<string, Set<string>>;

    // oxlint-disable-next-line consistent-function-scoping
    function isJavaScriptUrl(value: string): boolean {
      // React's own `sanitizeURL` pattern, which upstream eslint-plugin-react
      // uses too — this rule links readers to that upstream doc from every
      // message it emits.
      //
      // The previous `/^\s*javascript:/i` only stripped whitespace BEFORE the
      // scheme. The URL spec has the parser remove leading C0 controls and
      // space, and then strip every ASCII tab/LF/CR from ANYWHERE in the input,
      // so `java<TAB>script:alert(1)` and `javascript:alert(1)` both
      // resolve to `javascript:alert(1)`. Verified in Chrome and in Node's
      // WHATWG `URL`: same protocol, same href as the plain form this rule
      // already reported. A CVSS 9.5 / CWE-79 rule was silent on two live XSS
      // payloads whose only difference from a reported one is invisible
      // characters — which is what an attacker reaches for first.
      //
      // Written as two steps rather than one regex so the C0 range is code,
      // not raw control bytes in the source (no-control-regex): skip every
      // leading code unit at or below U+0020, drop tab/LF/CR, then compare
      // the scheme case-insensitively.
      let start = 0;
      while (start < value.length && value.charCodeAt(start) <= 0x20) start++;
      return /^javascript:/i.test(value.slice(start).replace(/[\t\n\r]/g, ''));
    }

    function checkAttribute(
      node: TSESTree.JSXAttribute,
      elementName: string,
    ): void {
      const propName =
        node.name.type === 'JSXIdentifier'
          ? node.name.name
          : `${node.name.namespace.name}:${node.name.name.name}`;

      // Check if this is a URL prop for standard elements
      const isUrlProp = URL_PROPS.has(propName);

      // Check if this is a configured custom component prop
      const customProps = componentPropsMap.get(elementName);
      const isCustomProp = customProps?.has(propName);

      if (!isUrlProp && !isCustomProp) return;

      if (!node.value) return;

      if (candidateStrings(node.value).some(isJavaScriptUrl)) {
        context.report({
          node,
          messageId: 'noScriptUrl',
        });
      }
    }

    return {
      before() {
        const [componentConfigs = [], { includeFromSettings = false } = {}] =
          options();
        // Build a map of component -> props to check
        componentPropsMap = new Map<string, Set<string>>();

        // Add custom component configurations
        for (const config of componentConfigs) {
          componentPropsMap.set(config.name, new Set(config.props));
        }

        // `includeFromSettings`: the link components shared settings declare
        if (includeFromSettings) {
          const linkComponents = (context.settings?.['linkComponents'] ??
            []) as LinkComponentSetting[];
          for (const entry of linkComponents) {
            const { name, linkAttribute = 'href' } =
              typeof entry === 'string' ? { name: entry } : entry;
            const props = componentPropsMap.get(name) ?? new Set<string>();
            for (const prop of [linkAttribute].flat()) props.add(prop);
            componentPropsMap.set(name, props);
          }
        }
      },
      JSXOpeningElement(node: TSESTree.JSXOpeningElement) {
        let elementName: string;

        if (node.name.type === 'JSXIdentifier') {
          elementName = node.name.name;
        } else if (node.name.type === 'JSXMemberExpression') {
          // Handle Component.SubComponent
          elementName = context.sourceCode.getText(node.name);
        } else {
          return;
        }

        for (const attr of node.attributes) {
          if (attr.type === 'JSXAttribute') {
            checkAttribute(attr, elementName);
          }
        }
      },
    };
  },
});
