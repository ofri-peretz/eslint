/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-sensitive-payload
 *
 * Detects storage of sensitive data in JWT payload.
 * JWT payloads are only base64-encoded, not encrypted.
 *
 * CWE-359: Exposure of Private Personal Information
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  objectKeyName,
} from '@interlace/eslint-devkit';
import {
  getOptionValue,
  hasOption,
  isSignOperation,
  joseBuilderChain,
  resolveObject,
  SENSITIVE_PAYLOAD_FIELDS,
} from '../../utils';
import type { ResolvedObject } from '../../utils';
import { mayCarryField } from '../../utils/type-info';
import {
  findVariable,
  resolveTerminal,
  thisMethodReturn,
} from '../../utils/value-flow';
import type { NoSensitivePayloadOptions } from '../../types';

type MessageIds = 'sensitivePayloadField' | 'wholeRecordSpread';

type RuleOptions = [NoSensitivePayloadOptions?];

export const noSensitivePayload = createRule<RuleOptions, MessageIds>({
  name: 'no-sensitive-payload',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-jwt-security/docs/rules/no-sensitive-payload.md',
      description:
        'Prevent storing sensitive data in JWT payload which is only base64-encoded',
      cwe: 'CWE-359',
      cvss: 5.3,
    },
    fixable: undefined,
    hasSuggestions: false,
    messages: {
      sensitivePayloadField: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Sensitive Data in JWT Payload',
        cwe: 'CWE-359',
        description:
          'JWT payloads are not encrypted - sensitive data like "{{fieldName}}" can be read by anyone',
        severity: 'MEDIUM',
        fix: 'Store sensitive data server-side, reference by ID in token',
        documentationLink: 'https://tools.ietf.org/html/rfc8725',
      }),
      wholeRecordSpread: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Whole Record Spread into JWT Payload',
        cwe: 'CWE-200',
        cvss: 5.3,
        description:
          'Spreading a whole object into the claims copies every field it has - including ones added later - into a token anyone can read',
        severity: 'MEDIUM',
        fix: 'Pick the claims explicitly: { sub: user.id, role: user.role }',
        documentationLink: 'https://tools.ietf.org/html/rfc8725',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          additionalSensitiveFields: {
            type: 'array',
            items: { type: 'string' },
            default: [],
            description: 'Additional field names to flag as sensitive',
          },
          trustedSanitizers: {
            type: 'array',
            items: { type: 'string' },
            default: [],
          },
          trustedAnnotations: {
            type: 'array',
            items: { type: 'string' },
            default: [],
          },
          strictMode: {
            type: 'boolean',
            default: false,
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    {
      additionalSensitiveFields: [],
      trustedSanitizers: [],
      trustedAnnotations: [],
      strictMode: false,
    },
  ],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let allSensitiveFields: Set<string>;
    let sourceCode: Readonly<TSESLint.SourceCode>;

    /**
     * A signed JAR request object (RFC 9101 §4): issued BY the client — `iss`
     * is the very same expression as its `client_id` claim — to the
     * authorization server (`aud`). Its claims ARE the authorization request
     * parameters, which the builder receives as an argument and spreads in.
     */
    const isSignedRequestObject = (payload: ResolvedObject): boolean => {
      const clientId = getOptionValue(payload, 'client_id');
      const issuer = getOptionValue(payload, 'iss');
      return (
        clientId !== undefined &&
        issuer !== undefined &&
        hasOption(payload, 'aud') &&
        sourceCode.getText(issuer) === sourceCode.getText(clientId)
      );
    };

    /**
     * Whether a spread copies the authorization parameters into a signed
     * request object: its source is a PARAMETER of the builder — the
     * parameters it was handed to sign. Anything else spread beside them (a
     * call result, a module value, a database row) is a record like any other
     * and is still reported.
     */
    const isAuthorizationParams = (
      spread: TSESTree.SpreadElement,
      payload: ResolvedObject,
    ): boolean => {
      if (!isSignedRequestObject(payload)) return false;
      const source = resolveTerminal(spread.argument, sourceCode);
      return (
        source.type === AST_NODE_TYPES.Identifier &&
        findVariable(sourceCode, source)?.defs[0]?.type === 'Parameter'
      );
    };

    /**
     * Whether a spread copies a record this file builds from an object
     * literal: `this.m()` where `m` is a method of the same class whose only
     * `return` is a literal with every key visible. The keys ARE the fields
     * the token gets, so the spread is no more opaque than writing them out;
     * a sensitive key among them is reported at the spread like any other.
     */
    const isSameClassLiteral = (spread: TSESTree.SpreadElement): boolean => {
      const source = resolveTerminal(spread.argument, sourceCode);
      if (source.type !== AST_NODE_TYPES.CallExpression) return false;
      const returned = thisMethodReturn(source);
      const record =
        returned === null ? null : resolveObject(returned, sourceCode);
      return (
        record !== null &&
        !record.opaque &&
        record.properties.every((prop) => {
          const key = objectKeyName(prop);
          return key !== null && !allSensitiveFields.has(key.toLowerCase());
        })
      );
    };

    return {
      before() {
        const options = context.options[0] ?? {};
        const additionalFields = options.additionalSensitiveFields ?? [];
        // Keys are compared lowercased, so the configured names must be too:
        // `['internalId']` matched nothing while `['internalid']` worked.
        allSensitiveFields = new Set([
          ...SENSITIVE_PAYLOAD_FIELDS,
          ...additionalFields.map((field) => field.toLowerCase()),
        ]);

        sourceCode = context.sourceCode;
      },
      CallExpression(node: TSESTree.CallExpression) {
        if (!isSignOperation(node, sourceCode)) {
          return;
        }

        /*
         * Where the claims are. jose's `.sign(key)` takes only the key — the
         * claims went into `new SignJWT(claims)` at the root of the chain.
         * Everywhere else they are the first argument. Either way they are
         * resolved structurally: an inline literal, a same-file const, a
         * spread of such a const. A payload this file cannot see is silent.
         */
        const chain = joseBuilderChain(node, sourceCode);
        const payload = resolveObject(
          chain === null ? node.arguments[0] : chain.builder.arguments[0],
          sourceCode,
        );
        if (payload === null) {
          return;
        }

        /*
         * `{ ...user }` where `user` is a parameter, a call result, a row:
         * every field it has — the password hash included, and any column
         * added next year — goes into a token anyone can base64-decode. The
         * fields cannot be listed here, so the spread itself is the finding
         * (CWE-200). With type information the declared fields ARE known, and
         * the spread is reported only when one of them is sensitive.
         */
        for (const spread of payload.opaqueSpreads) {
          if (
            !isAuthorizationParams(spread, payload) &&
            !isSameClassLiteral(spread) &&
            mayCarryField(spread.argument, sourceCode, allSensitiveFields)
          ) {
            context.report({ node: spread, messageId: 'wholeRecordSpread' });
          }
        }

        for (const prop of payload.properties) {
          // A computed or quoted key is still the field being put in the
          // token. `{ ['password']: p }` leaks exactly what `{ password: p }`
          // leaks.
          const keyText = objectKeyName(prop);
          if (
            keyText !== null &&
            allSensitiveFields.has(keyText.toLowerCase())
          ) {
            context.report({
              node: prop,
              messageId: 'sensitivePayloadField',
              data: { fieldName: keyText },
            });
          }
        }
      },
    };
  },
});

export default noSensitivePayload;
