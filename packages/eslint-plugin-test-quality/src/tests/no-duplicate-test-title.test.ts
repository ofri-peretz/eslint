import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noDuplicateTestTitle } from '../rules/no-duplicate-test-title';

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

ruleTester.run('no-duplicate-test-title', noDuplicateTestTitle, {
  valid: [
    {
      name: 'different titles identify different tests',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', () => {});\nit('b', () => {});",
    },
    {
      name: 'the same title in two suites is unambiguous',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\ndescribe('x', () => { it('a', () => {}); });\ndescribe('y', () => { it('a', () => {}); });",
    },
    {
      name: 'only one branch of an if/else registers',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nif (x) { it('a', () => {}); } else { it('a', () => {}); }",
    },
    {
      name: 'templated titles differ per case',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit.each([1,2])('%s', () => {}); it.each([3])('%s', () => {});",
    },
    {
      name: 'a title that is not static',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit(n, () => {}); it(n, () => {});",
    },
    {
      name: 'a skipped duplicate does not run',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', () => {}); it.skip('a', () => {});",
    },
    {
      name: 'the else branch first',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nif (x) {} else { it('a', () => {}); it('b', () => {}); }",
    },
    {
      name: 'a hook between tests',
      code: "describe('a', () => { beforeEach(() => {}); it('a', f); it('b', f); });",
    },
    {
      name: 'a focused suite has its own titles',
      code: "it('a', f); describe.only('b', () => { it('a', f); });",
    },
    {
      name: 'computed titles',
      code: 'it(1, f); it(1, f); it(`${a}`, f); it(`${a}`, f);',
    },
  ],
  invalid: [
    {
      name: 'two tests with one title cannot be told apart in a report',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\ndescribe('x', () => { it('a', () => {}); it('a', () => {}); });",
      errors: [{ messageId: 'duplicateTitle' }],
    },
    {
      name: 'a local helper declares the same title twice',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nconst make = () => { it('a', () => {}); };\ndescribe('s', () => { make(); it('a', () => {}); });",
      errors: [{ messageId: 'duplicateTitle' }],
    },
    {
      name: 'the else branch and after',
      code: "if (x) {} else { it('a', f); }\nit('a', f);",
      errors: [{ messageId: 'duplicateTitle' }],
    },
    {
      name: 'playwright describe blocks',
      code: "import { test } from '@playwright/test';\ntest.describe('s', () => { test(`a`, f); test('a', f); });",
      errors: [{ messageId: 'duplicateTitle' }],
    },
  ],
});
