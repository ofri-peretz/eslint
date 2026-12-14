/**
 * Tests for no-short-key-size (CWE-326)
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noShortKeySize } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

describe('no-short-key-size', () => {
  ruleTester.run('no-short-key-size', noShortKeySize, {
    valid: [
      {
        name: '2048 bits is the floor',
        code: "import crypto from 'crypto'; crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });",
      },
      {
        name: '4096 bits',
        code: "import crypto from 'crypto'; crypto.generateKeyPair('rsa', { modulusLength: 4096 }, cb);",
      },
      {
        name: 'a length the rule cannot read is silence',
        code: "import crypto from 'crypto'; crypto.generateKeyPairSync('rsa', { modulusLength: bits });",
      },
      {
        name: 'a string length is not a number',
        code: "import crypto from 'crypto'; crypto.generateKeyPairSync('rsa', { modulusLength: '1024' });",
      },
      {
        name: 'a key type that has no modulus',
        code: "import crypto from 'crypto'; crypto.generateKeyPairSync('ed25519'); crypto.generateKeyPairSync('ec', { modulusLength: 1024 });",
      },
      {
        name: 'a key type that is not a literal',
        code: "import crypto from 'crypto'; crypto.generateKeyPairSync(type, { modulusLength: 1024 });",
      },
      {
        name: 'no options',
        code: "import crypto from 'crypto'; crypto.generateKeyPairSync('rsa'); crypto.generateKeyPairSync();",
      },
      {
        name: 'a spread can replace the length',
        code: "import crypto from 'crypto'; crypto.generateKeyPairSync('rsa', { modulusLength: 1024, ...opts });",
      },
      {
        name: 'options with no modulusLength',
        code: "import crypto from 'crypto'; crypto.generateKeyPairSync('rsa', { publicExponent: 3 });",
      },
      {
        name: 'a local object named crypto',
        code: "const crypto = { generateKeyPairSync() {} }; crypto.generateKeyPairSync('rsa', { modulusLength: 512 });",
      },
      {
        name: 'another crypto function',
        code: "import crypto from 'crypto'; crypto.createSign('rsa', { modulusLength: 512 });",
      },
    ],
    invalid: [
      {
        name: 'a spread before the key does not hide it',
        code: "import crypto from 'crypto'; crypto.generateKeyPairSync('rsa', { ...opts, modulusLength: 1024 });",
        errors: [{ messageId: 'shortKey' }],
      },
      {
        name: 'RSA 1024',
        code: "import crypto from 'crypto'; crypto.generateKeyPairSync('rsa', { modulusLength: 1024 });",
        errors: [{ messageId: 'shortKey' }],
      },
      {
        name: 'generateKeyPair with a callback',
        code: "import crypto from 'crypto'; crypto.generateKeyPair('rsa', { modulusLength: 512 }, cb);",
        errors: [{ messageId: 'shortKey' }],
      },
      {
        name: 'rsa-pss',
        code: "import crypto from 'crypto'; crypto.generateKeyPairSync('rsa-pss', { modulusLength: 1024 });",
        errors: [{ messageId: 'shortKey' }],
      },
      {
        name: 'dsa',
        code: "import crypto from 'crypto'; crypto.generateKeyPairSync('dsa', { modulusLength: 1024, divisorLength: 160 });",
        errors: [{ messageId: 'shortKey' }],
      },
      {
        name: 'a const-held length and type',
        code: "import crypto from 'crypto'; const BITS = 1024; const T = 'rsa'; crypto.generateKeyPairSync(T, { modulusLength: BITS });",
        errors: [{ messageId: 'shortKey' }],
      },
      {
        name: 'an options object held in a const',
        code: "import crypto from 'crypto'; const opts = { modulusLength: 1024 }; crypto.generateKeyPairSync('rsa', opts);",
        errors: [{ messageId: 'shortKey' }],
      },
      {
        name: 'named import',
        code: "import { generateKeyPairSync } from 'crypto'; generateKeyPairSync('rsa', { modulusLength: 1024 });",
        errors: [{ messageId: 'shortKey' }],
      },
      {
        name: 'renamed import with a node: specifier',
        code: "import { generateKeyPair as gen } from 'node:crypto'; gen('rsa', { modulusLength: 1024 }, cb);",
        errors: [{ messageId: 'shortKey' }],
      },
      {
        name: 'namespace import',
        code: "import * as crypto from 'node:crypto'; crypto.generateKeyPairSync('rsa', { modulusLength: 1024 });",
        errors: [{ messageId: 'shortKey' }],
      },
      {
        name: 'required whole module',
        code: "const crypto = require('crypto'); crypto.generateKeyPairSync('rsa', { modulusLength: 1024 });",
        errors: [{ messageId: 'shortKey' }],
      },
      {
        name: 'destructured require',
        code: "const { generateKeyPairSync } = require('node:crypto'); generateKeyPairSync('rsa', { modulusLength: 1024 });",
        errors: [{ messageId: 'shortKey' }],
      },
      {
        name: 'bracket access',
        code: "import crypto from 'crypto'; crypto['generateKeyPairSync']('rsa', { modulusLength: 1024 });",
        errors: [{ messageId: 'shortKey' }],
      },
    ],
  });
});
