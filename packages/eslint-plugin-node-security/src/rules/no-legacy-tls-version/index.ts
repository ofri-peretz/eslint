/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-legacy-tls-version
 * CWE-327: Use of a Broken or Risky Cryptographic Algorithm
 *
 * `tls`, `https` and `http2` options that pin the protocol to SSLv3, TLS 1.0
 * or TLS 1.1: `minVersion`, `maxVersion` and `secureProtocol`.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
  resolveModuleBinding,
} from '@interlace/eslint-devkit';

import { resolveConstantString } from '../../utils/const-value';
import { finalOptionProperty } from '../../utils/final-option-property';
import { objectArgument } from '../../utils/node-call';

type MessageIds = 'legacyTlsVersion';

type RuleOptions = [];

/**
 * The Node core modules whose options object configures a TLS session.
 *
 * @protocol-constant the Node core modules that take TLS options, a closed Node API list and not a vocabulary of English words.
 */
const TLS_MODULES: ReadonlySet<string> = new Set(['tls', 'https', 'http2']);

/**
 * Each option's protocol grammar, as the pattern a pre-1.2 value matches.
 *
 * `minVersion` and `maxVersion` take `'TLSv1.2'`-style names;
 * `secureProtocol` takes OpenSSL method names (`'TLSv1_1_method'`).
 */
const LEGACY_VALUE: Readonly<Record<string, RegExp>> = {
  minVersion: /^(?:SSLv3|TLSv1(?:\.[01])?)$/,
  maxVersion: /^(?:SSLv3|TLSv1(?:\.[01])?)$/,
  secureProtocol: /^(?:SSLv[23]|TLSv1|TLSv1_1)_(?:client_|server_)?method$/,
};

export const noLegacyTlsVersion = createRule<RuleOptions, MessageIds>({
  name: 'no-legacy-tls-version',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-node-security/docs/rules/no-legacy-tls-version.md',
      description:
        'Disallow tls, https and http2 options that allow or force SSLv3, TLS 1.0 or TLS 1.1',
      cwe: 'CWE-327',
      cvss: 7.5,
    },
    messages: {
      legacyTlsVersion: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Legacy TLS protocol version',
        cwe: 'CWE-327',
        cvss: 7.5,
        description:
          '{{option}}: "{{value}}" allows or forces a protocol older than TLS 1.2. SSLv3, TLS 1.0 and TLS 1.1 have practical attacks (POODLE, BEAST) and were deprecated by RFC 8996.',
        severity: 'HIGH',
        fix: "Use minVersion: 'TLSv1.2' (or 'TLSv1.3') and drop secureProtocol",
        documentationLink: 'https://cwe.mitre.org/data/definitions/327.html',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    function check(node: TSESTree.CallExpression | TSESTree.NewExpression) {
      const binding = resolveModuleBinding(
        node.callee,
        context.sourceCode.getScope(node),
      );
      if (binding === undefined || !TLS_MODULES.has(binding.module)) return;

      for (const argument of node.arguments) {
        const options = objectArgument(context.sourceCode, argument);
        if (options === null) continue;
        for (const [option, legacy] of Object.entries(LEGACY_VALUE)) {
          const value = finalOptionProperty(options, option)?.value;
          if (value === undefined) continue;
          const resolved = resolveConstantString(context.sourceCode, value);
          if (resolved === null || !legacy.test(resolved.value)) continue;
          context.report({
            node: value,
            messageId: 'legacyTlsVersion',
            data: { option, value: resolved.value },
          });
        }
      }
    }

    return { CallExpression: check, NewExpression: check };
  },
});
