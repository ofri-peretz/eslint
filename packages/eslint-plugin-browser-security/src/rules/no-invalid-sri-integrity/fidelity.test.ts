/**
 * no-invalid-sri-integrity: the Quint fidelity model
 * (benchmarks/suites/fidelity/models/browser-security/no_invalid_sri_integrity.qnt) found no
 * divergence over its full domain; these cases pin its contract.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noInvalidSriIntegrity } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

describe('no-invalid-sri-integrity fidelity', () => {
  ruleTester.run('model contract', noInvalidSriIntegrity, {
    valid: [
      {
        name: "allowed: el.integrity = 'sha256-' + x;",
        code: "el.integrity = 'sha256-' + x;",
      },
    ],
    invalid: [
      {
        name: "flagged: el.integrity = 'md5-abc';",
        code: "el.integrity = 'md5-abc';",
        errors: [{ messageId: 'invalidIntegrity' }],
      },
      {
        name: "flagged: el.integrity = 'sha256-short';",
        code: "el.integrity = 'sha256-short';",
        errors: [{ messageId: 'invalidIntegrity' }],
      },
    ],
  });
});
