/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-short-key-size
 * CWE-326: Inadequate Encryption Strength
 *
 * `crypto.generateKeyPair` / `generateKeyPairSync` with a literal
 * `modulusLength` under 2048 bits for an RSA or DSA key.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

import {
  resolveConstant,
  resolveConstantString,
} from '../../utils/const-value';
import { exportName, objectArgument } from '../../utils/node-call';
import { finalOptionProperty } from '../../utils/final-option-property';

type MessageIds = 'shortKey';

type RuleOptions = [];

/**
 * Key types whose strength is the length of a modulus.
 *
 * @protocol-constant the `type` strings that `crypto.generateKeyPair` documents for modulus-based keys, a closed Node API list and not a vocabulary of English words.
 */
const MODULUS_KEY_TYPES: ReadonlySet<string> = new Set([
  'rsa',
  'rsa-pss',
  'dsa',
]);

/** NIST SP 800-131A: 112 bits of strength starts at a 2048-bit modulus. */
const MINIMUM_MODULUS_BITS = 2048;

export const noShortKeySize = createRule<RuleOptions, MessageIds>({
  name: 'no-short-key-size',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-node-security/docs/rules/no-short-key-size.md',
      description:
        'Disallow generating RSA or DSA key pairs with a modulusLength under 2048 bits',
      cwe: 'CWE-326',
      cvss: 5.9,
    },
    messages: {
      shortKey: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Key modulus shorter than 2048 bits',
        cwe: 'CWE-326',
        cvss: 5.9,
        description:
          'A {{bits}}-bit {{type}} modulus is below the 2048-bit floor. Factoring or discrete-log attacks on it are within reach of a well-funded attacker, and every signature or ciphertext it protects inherits that.',
        severity: 'MEDIUM',
        fix: 'modulusLength: 2048 at the least, 3072 or 4096 for long-lived keys; or generate an ed25519 / ec key pair instead',
        documentationLink: 'https://cwe.mitre.org/data/definitions/326.html',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const name = exportName(
          node.callee,
          context.sourceCode.getScope(node),
          'crypto',
        );
        if (name !== 'generateKeyPair' && name !== 'generateKeyPairSync') {
          return;
        }
        const type =
          node.arguments[0] === undefined
            ? null
            : resolveConstantString(context.sourceCode, node.arguments[0]);
        if (type === null || !MODULUS_KEY_TYPES.has(type.value)) return;

        const options = objectArgument(context.sourceCode, node.arguments[1]);
        const length =
          options === null
            ? undefined
            : finalOptionProperty(options, 'modulusLength')?.value;
        if (length === undefined) return;
        const bits = resolveConstant(context.sourceCode, length);
        if (
          bits === null ||
          typeof bits.value !== 'number' ||
          bits.value >= MINIMUM_MODULUS_BITS
        ) {
          return;
        }
        context.report({
          node: length,
          messageId: 'shortKey',
          data: { bits: String(bits.value), type: type.value },
        });
      },
    };
  },
});
