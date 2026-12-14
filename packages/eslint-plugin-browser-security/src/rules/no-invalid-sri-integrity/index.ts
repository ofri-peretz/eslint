/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-invalid-sri-integrity
 *
 * Disallows a malformed Subresource Integrity value. A browser silently
 * ignores an `integrity` token it cannot parse, so the script loads with no
 * protection while the markup still looks pinned.
 *
 * CWE-353: Missing Support for Integrity Check
 *
 * ## Detection method: structural-api
 *
 * A statically-known `integrity` value on JSX `<script>` / `<link>`, an
 * assignment to `.integrity`, or `setAttribute('integrity', ...)`. Each
 * whitespace-separated token must be `sha256-`, `sha384-` or `sha512-` followed
 * by base64 (or base64url) that decodes to exactly 32, 48 or 64 bytes, with an
 * optional `?options` suffix. An empty value is invalid. Dynamic values are
 * not reported.
 *
 * @see https://www.w3.org/TR/SRI/#the-integrity-attribute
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

type MessageIds = 'invalidIntegrity';
type RuleOptions = [];

const DIGEST_BYTES: Record<string, number> = {
  sha256: 32,
  sha384: 48,
  sha512: 64,
};

function isValidToken(token: string): boolean {
  const match =
    /^(sha256|sha384|sha512)-([A-Za-z0-9+/_-]+)(={0,2})(\?\S*)?$/.exec(token);
  if (match === null) return false;
  const [, algorithm, body, padding] = match as unknown as [
    string,
    string,
    string,
    string,
  ];
  const length = body.length + padding.length;
  if (padding.length > 0 && length % 4 !== 0) return false;
  return Math.floor((body.length * 3) / 4) === DIGEST_BYTES[algorithm];
}

/** Is this a well-formed `integrity` metadata value? */
export function isValidIntegrity(value: string): boolean {
  const tokens = value.split(/[ \t\n\f\r]+/).filter(Boolean);
  return tokens.length > 0 && tokens.every(isValidToken);
}

export const noInvalidSriIntegrity = createRule<RuleOptions, MessageIds>({
  name: 'no-invalid-sri-integrity',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-browser-security/docs/rules/no-invalid-sri-integrity.md',
      description:
        'Disallow a malformed Subresource Integrity (integrity) value',
      cwe: 'CWE-353',
      cvss: 5.3,
      confidence: 'high',
    },
    messages: {
      invalidIntegrity: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Invalid SRI integrity value (CWE-353)',
        cwe: 'CWE-353',
        cvss: 5.3,
        description:
          'This integrity value is not a valid sha256, sha384 or sha512 digest. Browsers ignore a token they cannot parse, so the resource loads with no integrity check at all.',
        severity: 'MEDIUM',
        fix: 'Regenerate it: openssl dgst -sha384 -binary FILE | openssl base64 -A, then prefix sha384-.',
        documentationLink:
          'https://developer.mozilla.org/en-US/docs/Web/Security/Subresource_Integrity',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const check = (node: TSESTree.Node | null | undefined): void => {
      const text = staticString(node);
      if (node && text !== null && !isValidIntegrity(text)) {
        context.report({ node, messageId: 'invalidIntegrity' });
      }
    };

    return {
      JSXOpeningElement(node: TSESTree.JSXOpeningElement) {
        if (
          node.name.type !== AST_NODE_TYPES.JSXIdentifier ||
          (node.name.name !== 'script' && node.name.name !== 'link')
        ) {
          return;
        }
        for (const attr of node.attributes) {
          if (
            attr.type !== AST_NODE_TYPES.JSXAttribute ||
            attr.name.type !== AST_NODE_TYPES.JSXIdentifier ||
            attr.name.name !== 'integrity'
          ) {
            continue;
          }
          const value = attr.value;
          if (value?.type === AST_NODE_TYPES.Literal) check(value);
          else if (
            value?.type === AST_NODE_TYPES.JSXExpressionContainer &&
            value.expression.type !== AST_NODE_TYPES.JSXEmptyExpression
          ) {
            check(value.expression);
          }
        }
      },
      AssignmentExpression(node: TSESTree.AssignmentExpression) {
        if (
          node.operator === '=' &&
          node.left.type === AST_NODE_TYPES.MemberExpression &&
          propertyName(node.left) === 'integrity'
        ) {
          check(node.right);
        }
      },
      CallExpression(node: TSESTree.CallExpression) {
        if (
          node.callee.type === AST_NODE_TYPES.MemberExpression &&
          propertyName(node.callee) === 'setAttribute' &&
          staticString(node.arguments[0])?.toLowerCase() === 'integrity'
        ) {
          check(node.arguments[1]);
        }
      },
    };
  },
});
