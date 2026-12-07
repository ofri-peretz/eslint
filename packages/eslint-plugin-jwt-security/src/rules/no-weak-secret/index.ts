/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-weak-secret
 *
 * Detects weak secrets used for HMAC-based JWT signing.
 * Weak secrets can be brute-forced, allowing attackers to forge tokens.
 *
 * CWE-326: Inadequate Encryption Strength
 *
 * @see https://tools.ietf.org/html/rfc8725
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  objectKeyName,
  propertyName,
  staticString,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import {
  isSignOperation,
  isSignatureVerifyOperation,
  jwtConfigOf,
  keyLiterals,
  keyNodesOf,
} from '../../utils';
import { originBinding } from '../../utils/value-flow';
import type { KeyLiteral } from '../../utils';
import type { NoWeakSecretOptions } from '../../types';

type MessageIds =
  'weakSecret' | 'shortSecret' | 'useStrongSecret' | 'nestAuthShortSecret';

type RuleOptions = [NoWeakSecretOptions?];

// Common weak secret patterns
const WEAK_SECRET_PATTERNS = [
  /^secret$/i,
  /^password$/i,
  /^123456/,
  /^test/i,
  /^demo/i,
  /^example/i,
  /^changeme/i,
  /^default/i,
];

/**
 * How many BYTES a key literal actually carries.
 *
 * A key's length in the source and its strength are different numbers the
 * moment an encoding is named: `Buffer.from('00112233445566778899aabbccddeeff',
 * 'hex')` is 32 characters and 16 bytes. Counting characters called that key
 * long enough for a 32-byte floor and reported nothing — for a key at half the
 * configured strength.
 */
const NEST_AUTH = '@nestjs/authentication';
/** The classes of `@nestjs/authentication` that take `{ key, allowShortSecret }`. */
const NEST_AUTH_KEY_CLASSES = new Set([
  'JwtSigner',
  'JwtVerifier',
  'JwtBearerProvider',
]);

function propertyNamed(
  object: TSESTree.ObjectExpression,
  name: string,
): TSESTree.Property | undefined {
  return object.properties.find(
    (p): p is TSESTree.Property =>
      p.type === AST_NODE_TYPES.Property && objectKeyName(p) === name,
  );
}

function decodedByteLength(value: string, encoding?: string): number {
  if (encoding === 'hex') return Math.floor(value.length / 2);
  if (encoding === 'base64' || encoding === 'base64url') {
    return Math.floor((value.replace(/=+$/u, '').length * 3) / 4);
  }
  /*
   * utf8, latin1, ascii and the unencoded default. One byte per character is
   * the floor for all of them — a multi-byte character only makes the key
   * longer — so counting characters can never overstate the strength.
   */
  return value.length;
}

export const noWeakSecret = createRule<RuleOptions, MessageIds>({
  name: 'no-weak-secret',
  /**
   * A fixture token signed with `'test-secret'` inside a test is not a
   * production key. Matches `no-hardcoded-secret`.
   */
  skipTestFiles: true,
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-jwt-security/docs/rules/no-weak-secret.md',
      description:
        'Require strong secrets (256+ bits) for HMAC-based JWT signing',
      cwe: 'CWE-326',
      cvss: 5.9,
    },
    fixable: undefined,
    hasSuggestions: false,
    messages: {
      weakSecret: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Weak JWT Secret',
        cwe: 'CWE-326',
        description: 'JWT secret is too weak and can be brute-forced',
        severity: 'HIGH',
        fix: 'Use crypto.randomBytes(32).toString("hex") for secrets',
        documentationLink: 'https://tools.ietf.org/html/rfc8725',
      }),
      shortSecret: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Short JWT Secret',
        cwe: 'CWE-326',
        description:
          'JWT secret must be at least 32 characters (256 bits) for HS256',
        severity: 'HIGH',
        fix: 'Generate a secret with: crypto.randomBytes(32).toString("hex")',
        documentationLink: 'https://tools.ietf.org/html/rfc8725',
      }),
      nestAuthShortSecret: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'allowShortSecret',
        cwe: 'CWE-326',
        description:
          'allowShortSecret lets an HMAC secret under the hash size through; anyone holding a token can guess it offline and sign their own.{{detail}}',
        severity: 'MEDIUM',
        fix: 'Generate a new secret with `openssl rand -base64 32`, rotate the services that share it, then remove allowShortSecret',
        documentationLink: 'https://github.com/nestjs/authentication/pull/119',
      }),
      useStrongSecret: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Use Strong Secret',
        description: 'Replace with cryptographically strong secret',
        severity: 'LOW',
        fix: 'Use process.env.JWT_SECRET with a 256-bit random value',
        documentationLink: 'https://nodejs.org/api/crypto.html',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          minSecretLength: {
            type: 'integer',
            default: 32,
            minimum: 16,
            description: 'Minimum secret length in characters',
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
          allowNestAuthShortSecret: {
            type: 'boolean',
            default: false,
            description:
              'Allow `allowShortSecret: true` of @nestjs/authentication, for a secret other services already share',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    {
      minSecretLength: 32,
      trustedSanitizers: [],
      trustedAnnotations: [],
      strictMode: false,
      allowNestAuthShortSecret: false,
    },
  ],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let minSecretLength: number;
    let allowNestAuthShortSecret: boolean;
    let sourceCode: Readonly<TSESLint.SourceCode>;

    /**
     * Check if a value matches known weak patterns
     */
    const isKnownWeakPattern = (value: string): boolean => {
      return WEAK_SECRET_PATTERNS.some((pattern) => pattern.test(value));
    };

    /**
     * Judge one literal that can reach the key position.
     *
     * `keyLiterals` already saw through consts, `||` / `??` fallbacks and the
     * byte wrappers jose is fed, and carried the `Buffer.from` encoding along:
     * a short secret is exactly as weak wrapped in an encoder as it is bare,
     * and a hex key is measured in BYTES, not source characters.
     */
    const checkLiteral = ({ literal, encoding }: KeyLiteral): void => {
      // Check string literals
      if (literal.type === 'Literal') {
        const secretValue = literal.value as string;

        // Check for known weak patterns
        if (isKnownWeakPattern(secretValue)) {
          context.report({
            node: literal,
            messageId: 'weakSecret',
          });
          return;
        }

        // Check for short secrets
        if (decodedByteLength(secretValue, encoding) < minSecretLength) {
          context.report({
            node: literal,
            messageId: 'shortSecret',
            data: {
              length: String(secretValue.length),
              minLength: String(minSecretLength),
            },
          });
        }
        return;
      }

      // Template literals with obvious weak values. `keyLiterals` only
      // yields a template with nothing to interpolate.
      const rawValue = literal.quasis[0]!.value.raw;
      if (isKnownWeakPattern(rawValue) || rawValue.length < minSecretLength) {
        context.report({
          node: literal,
          messageId: 'weakSecret',
        });
      }
    };

    const checkKeys = (keys: TSESTree.Node[]): void => {
      for (const key of keys) {
        keyLiterals(key, sourceCode).forEach(checkLiteral);
      }
    };

    /** `JwtModule.register({ secret })`, `expressjwt({ secret })`, … */
    const checkConfig = (
      node: TSESTree.CallExpression | TSESTree.NewExpression,
    ): boolean => {
      const config = jwtConfigOf(node, sourceCode);
      if (config === null) return false;
      checkKeys(config.keys);
      return true;
    };

    /** True when `node` is `export` of `@nestjs/authentication`. */
    const isNestAuth = (node: TSESTree.Node, names: Set<string>): boolean => {
      const origin = originBinding(node, sourceCode);
      return origin?.source === NEST_AUTH && names.has(origin.exportName!);
    };

    /**
     * The `{ key, allowShortSecret }` object of a `@nestjs/authentication`
     * call: `new JwtSigner(o)`, `new JwtVerifier(o)`, `new JwtBearerProvider(o)`,
     * `super(o)` in a class extending `JwtBearerProvider`, and the
     * `accessToken` of `AuthenticationModule.forRoot(...)`.
     */
    const nestAuthOptions = (
      node: TSESTree.CallExpression | TSESTree.NewExpression,
    ): TSESTree.ObjectExpression | null => {
      const [arg] = node.arguments;
      if (arg?.type !== AST_NODE_TYPES.ObjectExpression) return null;
      const { callee } = node;
      if (callee.type === AST_NODE_TYPES.Super) {
        const cls = sourceCode
          .getAncestors(node)
          .findLast(
            (a): a is TSESTree.ClassDeclaration | TSESTree.ClassExpression =>
              a.type === AST_NODE_TYPES.ClassDeclaration ||
              a.type === AST_NODE_TYPES.ClassExpression,
          );
        return cls?.superClass &&
          isNestAuth(cls.superClass, new Set(['JwtBearerProvider']))
          ? arg
          : null;
      }
      if (node.type === AST_NODE_TYPES.NewExpression) {
        return isNestAuth(callee, NEST_AUTH_KEY_CLASSES) ? arg : null;
      }
      if (
        callee.type !== AST_NODE_TYPES.MemberExpression ||
        propertyName(callee) !== 'forRoot' ||
        !isNestAuth(callee.object, new Set(['AuthenticationModule']))
      ) {
        return null;
      }
      const accessToken = propertyNamed(arg, 'accessToken')?.value;
      return accessToken?.type === AST_NODE_TYPES.ObjectExpression
        ? accessToken
        : null;
    };

    /** R1/R2 of the intent: report `allowShortSecret: true`, with the key's length. */
    const checkNestAuth = (
      node: TSESTree.CallExpression | TSESTree.NewExpression,
    ): void => {
      if (allowNestAuthShortSecret) return;
      const options = nestAuthOptions(node);
      if (options === null) return;
      const optIn = propertyNamed(options, 'allowShortSecret');
      if (
        optIn?.value.type !== AST_NODE_TYPES.Literal ||
        optIn.value.value !== true
      ) {
        return;
      }
      const key = staticString(propertyNamed(options, 'key')?.value);
      const detail =
        key === null ? '' : ` The key here is ${decodedByteLength(key)} bytes.`;
      context.report({
        node: optIn,
        messageId: 'nestAuthShortSecret',
        data: { detail },
      });
    };

    return {
      before() {
        const options = context.options[0] ?? {};
        ({ minSecretLength = 32, allowNestAuthShortSecret = false } = options);
        sourceCode = context.sourceCode;
      },
      CallExpression(node: TSESTree.CallExpression) {
        checkNestAuth(node);
        if (checkConfig(node)) {
          return;
        }
        // Check both sign and verify operations
        if (
          !isSignOperation(node, sourceCode) &&
          !isSignatureVerifyOperation(node, sourceCode)
        ) {
          return;
        }
        // jose's `.sign(key)`, NestJS's `{ secret }`, or the second argument.
        checkKeys(keyNodesOf(node, sourceCode));
      },
      NewExpression(node: TSESTree.NewExpression) {
        checkNestAuth(node);
        checkConfig(node);
      },
    };
  },
});

export default noWeakSecret;
