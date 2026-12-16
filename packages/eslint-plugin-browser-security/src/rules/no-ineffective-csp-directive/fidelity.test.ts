/**
 * no-ineffective-csp-directive: the Quint fidelity model
 * (benchmarks/suites/fidelity/models/browser-security/no_ineffective_csp_directive.qnt) found no
 * divergence over its full domain; these cases pin its contract.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noIneffectiveCspDirective } from './index';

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

describe('no-ineffective-csp-directive fidelity', () => {
  ruleTester.run('model contract', noIneffectiveCspDirective, {
    valid: [
      {
        name: 'allowed: <meta httpEquiv="Content-Security-Policy" content="default-s',
        code: '<meta httpEquiv="Content-Security-Policy" content="default-src \'self\'" />;',
      },
    ],
    invalid: [
      {
        name: 'flagged: <meta httpEquiv="Content-Security-Policy" content="frame-anc',
        code: '<meta httpEquiv="Content-Security-Policy" content="frame-ancestors \'none\'" />;',
        errors: [{ messageId: 'ineffectiveDirective' }],
      },
    ],
  });
});
