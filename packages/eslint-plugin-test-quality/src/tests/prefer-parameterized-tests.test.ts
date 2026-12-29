import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { preferParameterizedTests } from '../rules/prefer-parameterized-tests';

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

ruleTester.run('prefer-parameterized-tests', preferParameterizedTests, {
  valid: [
    {
      name: 'two similar tests are not yet a table',
      code: "import { expect, it, describe, test } from '@jest/globals';\nit('a', () => { const r = f(1); expect(r).toBe(2); });\nit('b', () => { const r = f(2); expect(r).toBe(3); });",
    },
    {
      name: 'tests that differ in code are different tests',
      code: "import { expect, it, describe, test } from '@jest/globals';\nit('a', () => { const r = f(1); expect(r).toBe(2); });\nit('b', () => { const r = g(1); expect(r).toBe(2); });\nit('c', () => { const r = h(1); expect(r).toBe(2); });",
    },
    {
      name: 'different patterns',
      code: "it('a1', () => { const x = f(/1/); expect(x).toBe(1); });\nit('a2', () => { const x = f(/2/); expect(x).toBe(1); });\nit('a3', () => { const x = f(/3/); expect(x).toBe(1); });\n",
    },
    {
      name: 'skipped tests',
      code: "it.skip('a1', () => { const x = f(1); expect(x).toBe(1); });\nit.skip('a2', () => { const x = f(2); expect(x).toBe(1); });\nit.skip('a3', () => { const x = f(3); expect(x).toBe(1); });\n",
    },
    {
      name: 'another test function',
      code: "specify('a1', () => { const x = f(1); expect(x).toBe(1); });\nspecify('a2', () => { const x = f(2); expect(x).toBe(1); });\nspecify('a3', () => { const x = f(3); expect(x).toBe(1); });\n",
    },
  ],
  invalid: [
    {
      name: 'three tests differing only in values are one table',
      code: "import { expect, it, describe, test } from '@jest/globals';\nit('a', () => { const r = f(1); expect(r).toBe(true); });\nit('b', () => { const r = f(2); expect(r).toBe(true); });\nit('c', () => { const r = f(3); expect(r).toBe(true); });",
      errors: [{ messageId: 'parameterize' }],
    },
    {
      name: 'two interleaved groups',
      code: "it('a1', () => { const x = f(1); expect(x).toBe(1); });\nit('b1', () => { g(1); h(); });\nit('a2', () => { const x = f(2); expect(x).toBe(1); });\nit('b2', () => { g(2); h(); });\nit('a3', () => { const x = f(3); expect(x).toBe(1); });\nit('b3', () => { g(3); h(); });\n",
      errors: [{ messageId: 'parameterize' }, { messageId: 'parameterize' }],
    },
    {
      name: 'null and number differ by kind only',
      code: "it('a1', () => { const x = f(null, 1); expect(x).toBe(1); });\nit('a2', () => { const x = f(null, 2); expect(x).toBe(1); });\nit('a3', () => { const x = f(null, 3); expect(x).toBe(1); });\n",
      errors: [{ messageId: 'parameterize' }],
    },
  ],
});
