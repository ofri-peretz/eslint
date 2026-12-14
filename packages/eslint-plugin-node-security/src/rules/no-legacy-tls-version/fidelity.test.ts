/**
 * no-legacy-tls-version: the Quint fidelity model
 * (benchmarks/suites/fidelity/models/node-security/no_legacy_tls_version.qnt) found no divergence
 * over its full domain; these cases pin its contract: the binding is proven from
 * the module, never from the spelling of the local name.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noLegacyTlsVersion } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

describe('no-legacy-tls-version fidelity', () => {
  ruleTester.run('module bindings', noLegacyTlsVersion, {
    valid: [
      {
        name: 'a local object with the same member names is not the Node module',
        code: `const tls = { connect() {} };
tls.connect({ minVersion: 'TLSv1' });`,
      },
    ],
    invalid: [
      {
        name: 'a renamed import is still the Node module',
        code: `import { connect as run } from 'node:tls';
run({ minVersion: 'TLSv1' });`,
        errors: [{ messageId: 'legacyTlsVersion' }],
      },
    ],
  });
});
