import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noTestRetries } from '../rules/no-test-retries';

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

ruleTester.run('no-test-retries', noTestRetries, {
  valid: [
    {
      name: 'a test without retries fails when it is wrong',
      code: "describe('s', () => { it('a', () => {}); });",
    },
    {
      name: 'retries() on another object is user code',
      code: "describe('s', () => { queue.retries(3); });",
    },
    {
      name: 'retries outside a suite',
      code: 'this.retries(2);',
    },
  ],
  invalid: [
    {
      name: 'jest.retryTimes hides flakiness',
      code: 'jest.retryTimes(3);',
      errors: [{ messageId: 'retries' }],
    },
    {
      name: 'mocha this.retries does the same',
      code: "describe('s', function () { this.retries(3); });",
      errors: [{ messageId: 'retries' }],
    },
    {
      name: 'the imported jest object configures retries too',
      code: "import { jest } from '@jest/globals';\njest.retryTimes(2);",
      errors: [{ messageId: 'retries' }],
    },
  ],
});
