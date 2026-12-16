/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-document-cookie
 *
 * Disallows writing `document.cookie` directly. The Cookie Store API
 * (`cookieStore.set()`) takes named options instead of a hand-built
 * `name=value; Secure; SameSite` string, so a missing attribute is a missing
 * property rather than a typo in a string.
 *
 * CWE-1004: Sensitive Cookie Without 'HttpOnly' Flag
 *
 * ## Detection method: structural-api
 *
 * An assignment (`=` or any compound operator) whose target is `document.cookie`,
 * with `document` as the global or `window.document` / `globalThis.document`.
 * Reads (`const c = document.cookie`) are not reported: the Cookie Store API
 * replaces the write path, and a read of a non-HttpOnly cookie has no safer
 * spelling to point at.
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/API/Cookie_Store_API
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import { isDocumentCookieTarget } from '../../utils/sensitive-value-evidence';

type MessageIds = 'documentCookie';
type RuleOptions = [];

export const noDocumentCookie = createRule<RuleOptions, MessageIds>({
  name: 'no-document-cookie',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-browser-security/docs/rules/no-document-cookie.md',
      description:
        'Disallow writing document.cookie; use the Cookie Store API instead',
      cwe: 'CWE-1004',
      cvss: 3.1,
      confidence: 'high',
    },
    messages: {
      documentCookie: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Direct document.cookie Write (CWE-1004)',
        cwe: 'CWE-1004',
        cvss: 3.1,
        description:
          'Writing document.cookie builds the cookie from a string, where a missing Secure or SameSite attribute is a typo nobody sees. A cookie set from script is also readable by every script on the page.',
        severity: 'LOW',
        fix: 'Use cookieStore.set({ name, value, sameSite: "strict" }), or set the cookie server-side with HttpOnly.',
        documentationLink:
          'https://developer.mozilla.org/en-US/docs/Web/API/Cookie_Store_API',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      AssignmentExpression(node: TSESTree.AssignmentExpression) {
        if (!isDocumentCookieTarget(node.left)) return;
        context.report({ node, messageId: 'documentCookie' });
      },
    };
  },
});
