/**
 * no-short-key-size: the Quint fidelity model
 * (benchmarks/suites/fidelity/models/node-security/no_short_key_size.qnt) found no divergence
 * over its full domain; these cases pin its contract: the binding is proven from
 * the module, never from the spelling of the local name.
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

describe('no-short-key-size fidelity', () => {
  ruleTester.run('module bindings', noShortKeySize, {
    valid: [
      {
        name: 'a local object with the same member names is not the Node module',
        code: `const crypto = { generateKeyPairSync() {} };
crypto.generateKeyPairSync('rsa', { modulusLength: 1024 });`,
      },
    ],
    invalid: [
      {
        name: 'a renamed import is still the Node module',
        code: `import { generateKeyPairSync as gen } from 'node:crypto';
gen('rsa', { modulusLength: 1024 });`,
        errors: [{ messageId: 'shortKey' }],
      },
    ],
  });
});
