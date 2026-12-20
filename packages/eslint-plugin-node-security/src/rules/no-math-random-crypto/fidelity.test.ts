/**
 * no-math-random-crypto — divergence the Quint fidelity model found
 * (benchmarks/suites/fidelity/models/node-security/no_math_random_crypto.qnt):
 * `globalThis.Math.random()` reads the same PRNG as `Math.random()` and was
 * silent in a cryptographic context.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noMathRandomCrypto } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

describe('no-math-random-crypto fidelity', () => {
  ruleTester.run('Math through a global object', noMathRandomCrypto, {
    valid: [
      {
        name: 'globalThis.Math.random for a retry jitter is not cryptographic',
        code: `export const delay = 100 + globalThis.Math.random() * 50;`,
      },
      {
        name: 'a Math property on an unrelated object is not the global Math',
        code: `const lib = { Math: { random: () => 4 } };
export const salt = lib.Math.random().toString(36).slice(2);`,
      },
    ],
    invalid: [
      {
        name: 'globalThis.Math.random as a salt is reported',
        code: `export const salt = globalThis.Math.random().toString(36).slice(2);`,
        errors: 1,
      },
      {
        name: 'globalThis.Math.random returned from a session-token generator is reported',
        code: `export function generateSessionToken() { return globalThis.Math.random().toString(36).slice(2); }`,
        errors: 1,
      },
      {
        name: "window['Math'].random as a nonce is reported",
        code: `export const nonce = window['Math'].random().toString(36);`,
        errors: 1,
      },
      {
        name: 'random destructured from globalThis.Math as a token is reported',
        code: `const { random } = globalThis.Math;
export const token = random().toString(36);`,
        errors: 1,
      },
    ],
  });
});

describe('no-math-random-crypto key-material sinks', () => {
  ruleTester.run(
    'a draw passed to a node:crypto key slot',
    noMathRandomCrypto,
    {
      valid: [
        {
          name: 'a draw hashed with createHash is a digest input, not key material',
          code: `import { createHash } from 'node:crypto';
export const h = createHash('sha1').update(String(Math.random())).digest('hex');`,
        },
        {
          name: 'the algorithm slot of createHmac is not key material',
          code: `import { createHmac } from 'node:crypto';
export const h = createHmac(pick(Math.random()), key);`,
        },
        {
          name: 'a same-named local createHmac is not node:crypto',
          code: `const createHmac = (a, b) => b;
export const h = createHmac('sha256', String(Math.random()));`,
        },
        {
          name: 'a CSPRNG key is fine',
          code: `import { createHmac, randomBytes } from 'node:crypto';
export const h = createHmac('sha256', randomBytes(32));`,
        },
      ],
      invalid: [
        {
          name: 'createHmac key from Math.random',
          code: `import { createHmac } from 'node:crypto';
export const h = createHmac('sha256', String(Math.random())).update(d).digest();`,
          errors: 1,
        },
        {
          name: 'createCipheriv iv from Math.random through a namespace import',
          code: `import * as c from 'crypto';
export const x = c.createCipheriv('aes-256-cbc', key, Buffer.from(Math.random().toString()));`,
          errors: 1,
        },
        {
          name: 'pbkdf2Sync salt from Math.random through require',
          code: `const { pbkdf2Sync } = require('node:crypto');
module.exports = pbkdf2Sync(pw, String(Math.random()), 1000, 32, 'sha256');`,
          errors: 1,
        },
      ],
    },
  );
});
