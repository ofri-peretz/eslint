/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: require-css-escape
 *
 * Requires `CSS.escape()` around a dynamic value spliced into a selector
 * string. An unescaped id or class containing `"`, `]`, `,` or a space changes
 * which elements match (selector injection) or throws a SyntaxError.
 *
 * CWE-74: Improper Neutralization of Special Elements in Output
 *
 * ## Detection method: structural-api
 *
 * The first argument of `querySelector`, `querySelectorAll`, `matches` or
 * `closest`, when it is a template literal or a `+` concatenation that
 * includes a non-literal part. Every such part must be a `CSS.escape(...)` call
 * (also `window.CSS.escape`). A selector that is a plain variable is not
 * reported: its construction is elsewhere.
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/API/CSS/escape_static
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'requireCssEscape';
type RuleOptions = [];

/**
 * @protocol-constant The DOM Element methods that parse a CSS selector string; a fixed platform list, not a vocabulary.
 */
const SELECTOR_METHODS = new Set([
  'querySelector',
  'querySelectorAll',
  'matches',
  'closest',
]);

function isCssEscapeCall(node: TSESTree.Node): boolean {
  if (
    node.type !== AST_NODE_TYPES.CallExpression ||
    node.callee.type !== AST_NODE_TYPES.MemberExpression ||
    propertyName(node.callee) !== 'escape'
  ) {
    return false;
  }
  const object = node.callee.object;
  if (object.type === AST_NODE_TYPES.Identifier) return object.name === 'CSS';
  return (
    object.type === AST_NODE_TYPES.MemberExpression &&
    propertyName(object) === 'CSS'
  );
}

/** The non-literal parts of a template or `+` chain, or null if it is neither. */
function dynamicParts(node: TSESTree.Node): TSESTree.Node[] | null {
  if (node.type === AST_NODE_TYPES.TemplateLiteral) return node.expressions;
  if (node.type === AST_NODE_TYPES.BinaryExpression && node.operator === '+') {
    const parts: TSESTree.Node[] = [];
    const walk = (n: TSESTree.Node): void => {
      if (n.type === AST_NODE_TYPES.BinaryExpression && n.operator === '+') {
        walk(n.left);
        walk(n.right);
      } else if (n.type !== AST_NODE_TYPES.Literal) {
        parts.push(n);
      }
    };
    walk(node);
    return parts;
  }
  return null;
}

export const requireCssEscape = createRule<RuleOptions, MessageIds>({
  name: 'require-css-escape',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-browser-security/docs/rules/require-css-escape.md',
      description:
        'Require CSS.escape() for a dynamic value spliced into a DOM selector',
      cwe: 'CWE-74',
      cvss: 4.3,
      confidence: 'medium',
    },
    messages: {
      requireCssEscape: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Unescaped value in a CSS selector (CWE-74)',
        cwe: 'CWE-74',
        cvss: 4.3,
        description:
          'A value inserted into a selector without CSS.escape() can contain quotes, brackets or commas that change what the selector matches, or make it throw.',
        severity: 'MEDIUM',
        fix: 'Pass the value through CSS.escape() before it enters the selector.',
        documentationLink:
          'https://developer.mozilla.org/en-US/docs/Web/API/CSS/escape_static',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        if (
          node.callee.type !== AST_NODE_TYPES.MemberExpression ||
          !SELECTOR_METHODS.has(propertyName(node.callee) ?? '')
        ) {
          return;
        }
        const arg = node.arguments[0];
        if (!arg) return;
        const parts = dynamicParts(arg);
        for (const part of parts ?? []) {
          if (!isCssEscapeCall(part)) {
            context.report({ node: part, messageId: 'requireCssEscape' });
          }
        }
      },
    };
  },
});
