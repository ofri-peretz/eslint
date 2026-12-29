import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noEmptyTestFile } from '../rules/no-empty-test-file';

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

ruleTester.run('no-empty-test-file', noEmptyTestFile, {
  valid: [
    {
      name: 'a test file with a test is fine',
      code: "it('a', () => {});",
      filename: 'sum.test.ts',
    },
    {
      name: 'a source file is not a test file',
      code: 'export const a = 1;',
      filename: 'sum.ts',
    },
    {
      name: 'a parameterized declaration counts',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit.each([1])('%s', () => {});",
      filename: 'sum.test.ts',
    },
    {
      name: 'Deno.test declares tests',
      code: "Deno.test('a', () => {});",
      filename: 'sum.test.ts',
    },
    {
      name: 'a rule tester run declares tests',
      code: "ruleTester.run('a', r, {});",
      filename: 'sum.test.ts',
    },
    {
      name: 'a tagged template table declares tests',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit.each`a\n${1}`('a', () => {});",
      filename: 'sum.test.ts',
    },
  ],
  invalid: [
    {
      name: 'a test file that declares nothing passes silently',
      code: "import { sum } from './sum';",
      filename: 'sum.test.ts',
      errors: [{ messageId: 'missingTest' }],
    },
    {
      name: 'a suite with no test inside is still empty',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\ndescribe('s', () => {});",
      filename: 'sum.test.ts',
      errors: [{ messageId: 'missingTest' }],
    },
    {
      name: 'a call that is not a chain',
      code: 'f()();',
      filename: 'sum.test.ts',
      errors: [{ messageId: 'missingTest' }],
    },
    {
      name: 'a computed call is not a test',
      code: '(a || b)();',
      filename: 'a.test.ts',
      errors: [{ messageId: 'missingTest' }],
    },
  ],
});
