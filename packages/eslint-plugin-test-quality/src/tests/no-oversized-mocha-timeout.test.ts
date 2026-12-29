import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noOversizedMochaTimeout } from '../rules/no-oversized-mocha-timeout';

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

ruleTester.run('no-oversized-mocha-timeout', noOversizedMochaTimeout, {
  valid: [
    {
      name: 'a timeout within the timer range is honoured',
      code: "describe('s', function () { this.timeout(5000); });",
    },
    {
      name: 'zero is the documented way to disable it',
      code: "describe('s', function () { this.timeout(0); });",
    },
    {
      name: 'a non-literal value is unknown',
      code: "describe('s', function () { this.timeout(limit); });",
    },
    {
      name: 'another this method',
      code: "it('a', function () { this.slow(3000000000); });",
    },
  ],
  invalid: [
    {
      name: 'a value above 2147483647 silently disables the timeout',
      code: "describe('s', function () { this.timeout(2147483648); });",
      errors: [{ messageId: 'oversized' }],
    },
    {
      name: 'the same applies inside a test',
      code: "it('a', function () { this.timeout(9999999999); });",
      errors: [{ messageId: 'oversized' }],
    },
    {
      name: 'an exponent literal in a hook disables the timeout too',
      code: 'beforeEach(function () { this.timeout(1e10); });',
      errors: [{ messageId: 'oversized' }],
    },
  ],
});
