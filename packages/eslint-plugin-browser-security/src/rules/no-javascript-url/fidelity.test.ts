/**
 * no-javascript-url: the Quint fidelity model
 * (benchmarks/suites/fidelity/models/browser-security/no_javascript_url.qnt) found no
 * divergence over its full domain; these cases pin its contract.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noJavascriptUrl } from './index';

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

describe('no-javascript-url fidelity', () => {
  ruleTester.run('model contract', noJavascriptUrl, {
    valid: [
      {
        name: "allowed: a.href = 'https://example.com';",
        code: "a.href = 'https://example.com';",
      },
      {
        name: "allowed: a.href = 'javascript';",
        code: "a.href = 'javascript';",
      },
    ],
    invalid: [
      {
        name: "flagged: a.href = 'javascript:alert(1)';",
        code: "a.href = 'javascript:alert(1)';",
        errors: [{ messageId: 'javascriptUrl' }],
      },
      {
        name: "flagged: a.href = ' JaVa\\tScript:alert(1)';",
        code: "a.href = ' JaVa\\tScript:alert(1)';",
        errors: [{ messageId: 'javascriptUrl' }],
      },
    ],
  });
});
