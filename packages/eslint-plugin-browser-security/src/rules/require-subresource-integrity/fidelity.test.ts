/**
 * require-subresource-integrity: the Quint fidelity model
 * (benchmarks/suites/fidelity/models/browser-security/require_subresource_integrity.qnt) found no
 * divergence over its full domain; these cases pin its contract.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { requireSubresourceIntegrity } from './index';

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

describe('require-subresource-integrity fidelity', () => {
  ruleTester.run('model contract', requireSubresourceIntegrity, {
    valid: [
      {
        name: 'cross-origin script with integrity',
        code: '<script src="https://cdn.example.com/a.js" integrity="sha384-oqVuAfXRKap7fdgcCY5uykM6+R9GqQ8K/uxy9rx7HNQlGYl1kPzQho1wx4JwY8wC" />',
      },
      { name: 'same-origin script', code: '<script src="/a.js" />' },
      {
        name: 'cross-origin icon link',
        code: '<link rel="icon" href="https://cdn.example.com/a.ico" />',
      },
    ],
    invalid: [
      {
        name: 'cross-origin script without integrity',
        code: '<script src="https://cdn.example.com/a.js" />',
        errors: [{ messageId: 'missingIntegrity' }],
      },
      {
        name: 'protocol-relative stylesheet',
        code: '<link rel="stylesheet" href="//cdn.example.com/a.css" />',
        errors: [{ messageId: 'missingIntegrity' }],
      },
    ],
  });
});
