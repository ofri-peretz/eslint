/**
 * Coverage-gap tests for no-short-key-size: argument shapes.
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

describe('no-short-key-size coverage gaps', () => {
  ruleTester.run('no-short-key-size', noShortKeySize, {
    valid: [
      {
        name: 'a non-object options argument',
        code: "import crypto from 'crypto'; crypto.generateKeyPairSync('rsa', 1024);",
      },
      {
        name: 'a let-held options object is not followed',
        code: "import crypto from 'crypto'; let o = { modulusLength: 1024 }; crypto.generateKeyPairSync('rsa', o);",
      },
      {
        name: 'a type assertion around a long enough length',
        code: "import crypto from 'crypto'; crypto.generateKeyPairSync('rsa', { modulusLength: 2048 } as const);",
      },
    ],
    invalid: [
      {
        name: 'a type assertion around the options does not hide the length',
        code: "import crypto from 'crypto'; crypto.generateKeyPairSync('rsa', { modulusLength: 1024 } as const);",
        errors: [{ messageId: 'shortKey' }],
      },
    ],
  });
});
