/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-ineffective-csp-directive
 *
 * Disallows directives in a `<meta http-equiv="Content-Security-Policy">` tag
 * that the browser ignores there: `frame-ancestors`, `report-uri`, `report-to`
 * and `sandbox` only work in the HTTP header. The page looks protected and is
 * not.
 *
 * CWE-693: Protection Mechanism Failure
 *
 * ## Detection method: structural-api
 *
 * A JSX `<meta http-equiv="Content-Security-Policy" content="...">`, or a
 * variable that is assigned both `.httpEquiv = 'Content-Security-Policy'` and a
 * `.content = '...'` (also via `setAttribute`), whose static policy text has one
 * of those directives. Directive names are matched whole, case-insensitively.
 *
 * @see https://www.w3.org/TR/CSP3/#meta-element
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

type MessageIds = 'ineffectiveDirective';
type RuleOptions = [];

const HEADER_ONLY = new Set([
  'frame-ancestors',
  'report-uri',
  'report-to',
  'sandbox',
]);
const CSP_META = /^content-security-policy(-report-only)?$/i;

/** The header-only directive names a policy text uses, in order. */
export function headerOnlyDirectives(policy: string): string[] {
  const found: string[] = [];
  for (const segment of policy.split(';')) {
    const name = segment.trim().split(/\s+/)[0]?.toLowerCase();
    if (name && HEADER_ONLY.has(name)) found.push(name);
  }
  return found;
}

interface Pending {
  csp: boolean;
  contents: TSESTree.Node[];
}

export const noIneffectiveCspDirective = createRule<RuleOptions, MessageIds>({
  name: 'no-ineffective-csp-directive',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-browser-security/docs/rules/no-ineffective-csp-directive.md',
      description:
        'Disallow CSP directives that a meta-tag policy ignores (frame-ancestors, report-uri, report-to, sandbox)',
      cwe: 'CWE-693',
      cvss: 5.3,
      confidence: 'high',
    },
    messages: {
      ineffectiveDirective: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'CSP directive ignored in <meta> (CWE-693)',
        cwe: 'CWE-693',
        cvss: 5.3,
        description:
          '"{{directive}}" is only honoured in the Content-Security-Policy HTTP header. In a <meta> tag the browser drops it, so the page is not protected the way this policy says.',
        severity: 'MEDIUM',
        fix: 'Send this directive in the HTTP response header and keep the <meta> policy for directives it supports.',
        documentationLink:
          'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy#csp_in_meta_elements',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let tracked: Map<string, Pending>;

    const report = (node: TSESTree.Node, policy: string | null): void => {
      if (policy === null) return;
      for (const directive of headerOnlyDirectives(policy)) {
        context.report({
          node,
          messageId: 'ineffectiveDirective',
          data: { directive },
        });
      }
    };
    const entry = (name: string): Pending => {
      let pending = tracked.get(name);
      if (!pending) {
        pending = { csp: false, contents: [] };
        tracked.set(name, pending);
      }
      return pending;
    };
    const record = (
      object: TSESTree.Node,
      attribute: string,
      value: TSESTree.Node | undefined,
    ): void => {
      if (object.type !== AST_NODE_TYPES.Identifier) return;
      if (attribute === 'httpequiv' || attribute === 'http-equiv') {
        if (CSP_META.test(staticString(value) ?? ''))
          entry(object.name).csp = true;
      } else if (attribute === 'content' && value) {
        entry(object.name).contents.push(value);
      }
    };

    return {
      before() {
        tracked = new Map();
      },
      JSXOpeningElement(node: TSESTree.JSXOpeningElement) {
        if (
          node.name.type !== AST_NODE_TYPES.JSXIdentifier ||
          node.name.name !== 'meta'
        ) {
          return;
        }
        let csp = false;
        let content: TSESTree.Node | undefined;
        for (const attr of node.attributes) {
          if (
            attr.type !== AST_NODE_TYPES.JSXAttribute ||
            attr.name.type !== AST_NODE_TYPES.JSXIdentifier
          ) {
            continue;
          }
          const name = attr.name.name.toLowerCase();
          const raw = attr.value;
          const value: TSESTree.Node | undefined =
            raw?.type === AST_NODE_TYPES.JSXExpressionContainer
              ? raw.expression.type === AST_NODE_TYPES.JSXEmptyExpression
                ? undefined
                : raw.expression
              : (raw ?? undefined);
          if (name === 'http-equiv' || name === 'httpequiv') {
            csp = CSP_META.test(staticString(value) ?? '');
          } else if (name === 'content') {
            content = value;
          }
        }
        if (csp && content) report(content, staticString(content));
      },
      AssignmentExpression(node: TSESTree.AssignmentExpression) {
        if (
          node.operator !== '=' ||
          node.left.type !== AST_NODE_TYPES.MemberExpression
        ) {
          return;
        }
        record(
          node.left.object,
          (propertyName(node.left) ?? '').toLowerCase(),
          node.right,
        );
      },
      CallExpression(node: TSESTree.CallExpression) {
        if (
          node.callee.type === AST_NODE_TYPES.MemberExpression &&
          propertyName(node.callee) === 'setAttribute'
        ) {
          record(
            node.callee.object,
            (staticString(node.arguments[0]) ?? '').toLowerCase(),
            node.arguments[1],
          );
        }
      },
      'Program:exit'() {
        for (const { csp, contents } of tracked.values()) {
          if (!csp) continue;
          for (const node of contents) report(node, staticString(node));
        }
      },
    };
  },
});
