import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noAsyncTestWithDone } from '../rules/no-async-test-with-done';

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

ruleTester.run('no-async-test-with-done', noAsyncTestWithDone, {
  valid: [
    {
      name: 'a done callback on a synchronous test is one signal',
      code: "it('a', (done) => { f(done); });",
    },
    {
      name: 'an async test with no parameter is one signal',
      code: "it('a', async () => { await f(); });",
    },
    {
      name: 'vitest passes a context object instead',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', async (ctx) => { await f(); });",
    },
    {
      name: 'an unknown modifier is not a test declaration',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit.each([1])('a', async (x) => { await x; });",
    },
    {
      name: 'a skip-if is not judged',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit.skipIf(x)('a', async (done) => {});",
    },
    {
      name: 'a table row is not done',
      code: "it.each([1])('a', async (value) => {});",
    },
  ],
  invalid: [
    {
      name: 'async plus done gives the runner two signals',
      code: "it('a', async (done) => { await f(); done(); });",
      errors: [{ messageId: 'mixed' }],
    },
    {
      name: 'hooks have the same conflict',
      code: 'beforeEach(async (done) => { await f(); done(); });',
      errors: [{ messageId: 'mixed' }],
    },
    {
      name: 'a focused test',
      code: "it.only('a', async (done) => {});",
      errors: [{ messageId: 'mixed' }],
    },
  ],
});
