/**
 * Tests for no-weak-secret rule
 * Security: CWE-326 (Encryption Strength)
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noWeakSecret } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
  },
});

// 32+ character strong secret for testing
const STRONG_SECRET = 'ThisIsAVeryStrongSecretThatIs32Ch+';

describe('no-weak-secret', () => {
  describe('Valid Code - Strong Secrets', () => {
    ruleTester.run('valid - strong secrets', noWeakSecret, {
      valid: [
        // Environment variable
        {
          name: 'the secret comes from the environment, length unknown here',
          code: `import jwt from 'jsonwebtoken';
jwt.sign(payload, process.env.JWT_SECRET);`,
        },
        // Long secret (32+ chars)
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign(payload, '${STRONG_SECRET}');`,
        },
        // Non-literal (function call)
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign(payload, getSecret());`,
        },
        // Variable reference
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign(payload, secret);`,
        },
        // crypto.randomBytes
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign(payload, crypto.randomBytes(32).toString('hex'));`,
        },
        // Verify with env
        {
          code: `import jwt from 'jsonwebtoken';
jwt.verify(token, process.env.JWT_SECRET);`,
        },
      ],
      invalid: [],
    });
  });

  describe('Invalid Code - Weak Secrets', () => {
    ruleTester.run('invalid - weak secrets', noWeakSecret, {
      valid: [],
      invalid: [
        // Known weak pattern: "secret"
        {
          name: 'a six-character secret is inside brute-force range',
          code: `import jwt from 'jsonwebtoken';
jwt.sign(payload, 'secret');`,
          errors: [{ messageId: 'weakSecret' }],
        },
        // Known weak pattern: "password"
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign(payload, 'password');`,
          errors: [{ messageId: 'weakSecret' }],
        },
        // Short secret
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign(payload, 'short');`,
          errors: [{ messageId: 'shortSecret' }],
        },
        // Just under minimum (31 chars)
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign(payload, 'abcdefghijklmnopqrstuvwxyz12345');`,
          errors: [{ messageId: 'shortSecret' }],
        },
        // Known weak: test
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign(payload, 'testkey');`,
          errors: [{ messageId: 'weakSecret' }],
        },
        // Known weak: demo
        {
          code: `import jwt from 'jsonwebtoken';
jwt.verify(token, 'demo123');`,
          errors: [{ messageId: 'weakSecret' }],
        },
        // Template literal with weak value
        {
          code: 'import jwt from "jsonwebtoken";\njwt.sign(payload, `secret`);',
          errors: [{ messageId: 'weakSecret' }],
        },
        // Known weak: changeme
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign(payload, 'changeme');`,
          errors: [{ messageId: 'weakSecret' }],
        },
        // An empty fallback is a key, not a missing one: jose 5.10.0 verifies a
        // token signed with '' and jsonwebtoken 8.5.1 accepts alg none with it.
        {
          name: 'an empty ?? fallback still reaches verify as the key',
          code: `import jwt from 'jsonwebtoken';
jwt.verify(token, process.env.JWT_SECRET ?? '');`,
          errors: [{ messageId: 'shortSecret' }],
        },
        {
          name: 'an empty || fallback still reaches sign as the key',
          code: `import jwt from 'jsonwebtoken';
jwt.sign(payload, process.env.JWT_SECRET || '');`,
          errors: [{ messageId: 'shortSecret' }],
        },
      ],
    });
  });

  describe('Configuration Options', () => {
    ruleTester.run('config - custom min length', noWeakSecret, {
      valid: [
        // 16 char secret with minSecretLength: 16
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign(payload, 'sixteen_chars!!!');`,
          options: [{ minSecretLength: 16 }],
        },
      ],
      invalid: [
        // 15 chars with minSecretLength: 16
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign(payload, 'fifteen_chars!!');`,
          options: [{ minSecretLength: 16 }],
          errors: [{ messageId: 'shortSecret' }],
        },
      ],
    });
  });
});

// ---------------------------------------------------------------------------
// FP/FN audit 2026-10
// ---------------------------------------------------------------------------
describe('no-weak-secret — audit 2026-10', () => {
  ruleTester.run('structural key resolution', noWeakSecret, {
    valid: [
      {
        name: 'FP-9: a fixture secret in a test file',
        filename: 'src/auth/auth.middleware.test.ts',
        code: `import jwt from 'jsonwebtoken';
jwt.sign({ sub: 'u1' }, 'test-secret');`,
      },
      {
        name: "FP-3: a node:crypto Sign object's 'base64' encoding is not a secret",
        code: `import jwt from 'jsonwebtoken';
import { createSign } from 'node:crypto';
const signer = createSign('RSA-SHA1');
signer.sign(privateKey, 'base64');`,
      },
      {
        name: 'a long fallback is not weak',
        code: `import jwt from 'jsonwebtoken';
jwt.sign(p, process.env.S || 'a-sufficiently-long-and-random-secret-value-32');`,
      },
    ],
    invalid: [
      {
        name: 'FN-1: a weak || fallback behind an env var',
        code: `import jwt from 'jsonwebtoken';
jwt.sign({ sub }, process.env.JWT_SECRET || 'secret');`,
        errors: [{ messageId: 'weakSecret' }],
      },
      {
        name: 'FN-1: a weak secret one const away',
        code: `import jwt from 'jsonwebtoken';
const JWT_SECRET = 'short';
jwt.sign({ sub }, JWT_SECRET);`,
        errors: [{ messageId: 'shortSecret' }],
      },
      {
        name: "FN-2: jose's SignJWT(...).sign(key) with a weak byte key",
        code: `import { SignJWT } from 'jose';
await new SignJWT({ sub }).setProtectedHeader({ alg: 'HS256' }).sign(new TextEncoder().encode('secret'));`,
        errors: [{ messageId: 'weakSecret' }],
      },
      {
        name: 'FN-3: a NestJS per-call secret that is short',
        code: `import { JwtService } from '@nestjs/jwt';
export const f = (svc, p) => svc.sign(p, { secret: 'tiny', expiresIn: '1h' });`,
        errors: [{ messageId: 'shortSecret' }],
      },
      {
        name: 'FN-4: express-jwt with a short secret',
        code: `import { expressjwt } from 'express-jwt';
expressjwt({ secret: 'shhhhhhared-secret', algorithms: ['HS256'] });`,
        errors: [{ messageId: 'shortSecret' }],
      },
      {
        name: 'a hex byte key resolved through a const keeps its encoding',
        code: `import jwt from 'jsonwebtoken';
const HEX = '00112233445566778899aabbccddeeff';
jwt.sign(p, Buffer.from(HEX, 'hex'));`,
        errors: [{ messageId: 'shortSecret' }],
      },
    ],
  });
});

// ---------------------------------------------------------------------------
// Edges pinned by mutation testing (npm run mutation -- --plugin jwt-security).
// Each fixture is the input that tells the rule apart from a Stryker mutant
// that survived the suite above; see docs/MUTATION_TESTING.md.
// ---------------------------------------------------------------------------

ruleTester.run('mutation-guided edges', noWeakSecret, {
  valid: [
    {
      name: 'a base64 key of exactly 32 bytes meets the 32-byte floor',
      code: `import jwt from 'jsonwebtoken';
jwt.sign(p, Buffer.from('QUJDREVGR0hJSktMTU5PUFFSU1RVVldYWVpbXF1eX2A=', 'base64'));`,
    },
    {
      name: 'a template-literal key of exactly the minimum length is long enough',
      code: `import jwt from 'jsonwebtoken';
jwt.sign(p, \`Kq7mP2vX9nL4wR8tY3bF6hJ1cZ5gD0sA\`);`,
    },
    {
      name: 'a strong key that merely CONTAINS a placeholder word is not a placeholder',
      code: `import jwt from 'jsonwebtoken';
jwt.sign(p, 'Kq7-latest-democracy-counterexample-pleasechangeme-nondefault-x123456-topsecret-mypassword');`,
    },
    {
      name: "a long key starting with 'secretariat' is not the word 'secret'",
      code: `import jwt from 'jsonwebtoken';
jwt.sign(p, 'secretariat-k8Qz2vN7pL4xR9mT1wY6hJ3cZ5gD0sA');`,
    },
    {
      name: "a long key starting with 'passwordless' is not the word 'password'",
      code: `import jwt from 'jsonwebtoken';
jwt.sign(p, 'passwordless-k8Qz2vN7pL4xR9mT1wY6hJ3cZ5gD0sA');`,
    },
  ],
  invalid: [
    {
      name: 'a base64 key is measured in decoded bytes: 44 characters, 31 bytes, == padding',
      code: `import jwt from 'jsonwebtoken';
jwt.sign(p, Buffer.from('QUJDREVGR0hJSktMTU5PUFFSU1RVVldYWVpbXF1eXw==', 'base64'));`,
      errors: [{ messageId: 'shortSecret' }],
    },
    {
      name: 'a passport-jwt Strategy is configured with new, and its key is read',
      code: `import { Strategy } from 'passport-jwt';
new Strategy({ secretOrKey: 'k8Qz2vN7pL4x' }, verify);`,
      errors: [{ messageId: 'shortSecret' }],
    },
  ],
});

/*
 * `@nestjs/authentication` 0.1.7 (nestjs/authentication#119) lets an HMAC
 * secret under the hash's size through when `allowShortSecret: true` is set;
 * before it, a short secret failed at startup. Intent:
 * docs/intents/nestjs-authentication-0.1.7-allow-short-secret.
 */
ruleTester.run('nestjs-authentication allowShortSecret', noWeakSecret, {
  valid: [
    {
      name: 'allowShortSecret: false keeps the minimum',
      code: `import { JwtSigner } from '@nestjs/authentication';
new JwtSigner({ key: process.env.JWT_SECRET, allowShortSecret: false });`,
    },
    {
      name: 'a value that is not the literal true is not read',
      code: `import { JwtVerifier } from '@nestjs/authentication';
new JwtVerifier({ key: process.env.JWT_SECRET, allowShortSecret: flags.short });`,
    },
    {
      name: 'a spread is not read',
      code: `import { JwtSigner } from '@nestjs/authentication';
new JwtSigner({ ...opts });`,
    },
    {
      name: 'a locally named JwtSigner is not the package one',
      code: `class JwtSigner { constructor(o) {} }
new JwtSigner({ key: process.env.K, allowShortSecret: true });`,
    },
    {
      name: 'allowShortSecret on an unrelated call',
      code: `import { configure } from './local';
configure({ allowShortSecret: true });`,
    },
    {
      name: 'a class from another package with the same export name',
      code: `import { JwtSigner } from 'other-auth';
new JwtSigner({ key: process.env.K, allowShortSecret: true });`,
    },
    {
      name: 'another export of @nestjs/authentication',
      code: `import { PasswordResetHandler } from '@nestjs/authentication';
new PasswordResetHandler({ allowShortSecret: true });`,
    },
    {
      name: 'forRoot without accessToken options in source',
      code: `import { AuthenticationModule } from '@nestjs/authentication';
AuthenticationModule.forRoot(options);
AuthenticationModule.forRoot({ accessToken: tokenOptions });
AuthenticationModule.forRootAsync({ accessToken: { allowShortSecret: true } });`,
    },
    {
      name: 'forRoot with no accessToken at all',
      code: `import { AuthenticationModule } from '@nestjs/authentication';
AuthenticationModule.forRoot({ refreshToken: { allowShortSecret: true } });`,
    },
    {
      name: 'super() of a class that does not extend JwtBearerProvider',
      code: `import { JwtBearerProvider, JwtSigner } from '@nestjs/authentication';
class A extends JwtSigner { constructor() { super({ allowShortSecret: true }); } }
class B extends Base { constructor() { super({ allowShortSecret: true }); } }`,
    },
    {
      name: 'the project keeps a shared secret and says so in its config',
      code: `import { JwtSigner } from '@nestjs/authentication';
new JwtSigner({ key: process.env.K, allowShortSecret: true });`,
      options: [{ allowNestAuthShortSecret: true }],
    },
  ],
  invalid: [
    {
      name: "the intent's fixture: forRoot accessToken and a short literal key",
      code: `import { AuthenticationModule, JwtSigner } from '@nestjs/authentication';
AuthenticationModule.forRoot({
  accessToken: { key: process.env.JWT_SECRET, allowShortSecret: true },
});
const signer = new JwtSigner({ key: 'shortsecret', allowShortSecret: true });`,
      errors: [
        {
          messageId: 'nestAuthShortSecret',
          line: 3,
          data: { detail: '' },
        },
        {
          messageId: 'nestAuthShortSecret',
          line: 5,
          data: { detail: ' The key here is 11 bytes.' },
        },
      ],
    },
    {
      name: 'an aliased JwtVerifier',
      code: `import { JwtVerifier as V } from '@nestjs/authentication';
new V({ key: process.env.K, allowShortSecret: true });`,
      errors: [{ messageId: 'nestAuthShortSecret' }],
    },
    {
      name: 'super() of a class extending JwtBearerProvider',
      code: `import { JwtBearerProvider } from '@nestjs/authentication';
class Bearer extends JwtBearerProvider {
  constructor() { super({ key: process.env.K, allowShortSecret: true }); }
}`,
      errors: [{ messageId: 'nestAuthShortSecret', line: 3 }],
    },
    {
      name: 'super() of a class expression extending JwtBearerProvider',
      code: `import { JwtBearerProvider } from '@nestjs/authentication';
const Bearer = class extends JwtBearerProvider {
  constructor() { super({ key: process.env.K, allowShortSecret: true }); }
};`,
      errors: [{ messageId: 'nestAuthShortSecret', line: 3 }],
    },
    {
      name: 'a new JwtBearerProvider',
      code: `import { JwtBearerProvider } from '@nestjs/authentication';
new JwtBearerProvider({ key: \`k\`, allowShortSecret: true });`,
      errors: [
        {
          messageId: 'nestAuthShortSecret',
          data: { detail: ' The key here is 1 bytes.' },
        },
      ],
    },
    {
      name: "a quoted, a computed and AuthenticationModule['forRoot'] spell the same call",
      code: `import { AuthenticationModule, JwtSigner } from '@nestjs/authentication';
new JwtSigner({ 'allowShortSecret': true });
AuthenticationModule['forRoot']({ accessToken: { ['allowShortSecret']: true } });`,
      errors: [
        { messageId: 'nestAuthShortSecret', line: 2 },
        { messageId: 'nestAuthShortSecret', line: 3 },
      ],
    },
  ],
});
