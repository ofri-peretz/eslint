import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noAsyncSuiteCallback } from '../rules/no-async-suite-callback';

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

ruleTester.run('no-async-suite-callback', noAsyncSuiteCallback, {
  valid: [
    {
      name: 'a synchronous suite registers every test',
      code: "describe('s', () => { it('a', async () => { await f(); }); });",
    },
    {
      name: 'vitest awaits the suite',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\ndescribe('s', async () => { await f(); it('a', () => {}); });",
    },
    {
      name: 'a helper that declares nothing after its await',
      code: "async function make() { it('a', () => {}); await f(); }\ndescribe('s', () => { make(); });",
    },
    {
      name: 'a helper called inside a test is not the suite',
      code: "async function make() { await f(); it('a', () => {}); }\ndescribe('s', () => { it('b', () => make()); });",
    },
    {
      name: 'a skipped suite is not run',
      code: "xdescribe('s', async () => { await f(); });",
    },
    {
      name: 'describe.skip is not run',
      code: "describe.skip('s', async () => { await f(); });",
    },
    {
      name: 'a suite without a callback',
      code: "describe('s');",
    },
    {
      name: 'an imported callback is unknown',
      code: "import s from './s';\ndescribe('a', s);",
    },
    {
      name: 'a non call expression statement',
      code: "describe('s', () => { a; await1 = 2; });",
    },
    {
      name: 'a synchronous helper',
      code: "const h = () => {}; describe('a', () => { h(); });",
    },
  ],
  invalid: [
    {
      name: 'an async suite with no await is one edit away from losing tests',
      code: "describe('s', async () => { it('a', () => {}); });",
      errors: [
        {
          messageId: 'removeAsync',
          suggestions: [
            {
              messageId: 'remove',
              output: "describe('s', () => { it('a', () => {}); });",
            },
          ],
        },
      ],
    },
    {
      name: 'tests after an await are never registered',
      code: "describe('s', async () => { await f(); it('a', () => {}); });",
      errors: [{ messageId: 'dropped' }],
    },
    {
      name: 'for await counts as an await',
      code: "describe('s', async () => { for await (const x of y) {} it('a', () => {}); });",
      errors: [{ messageId: 'dropped' }],
    },
    {
      name: 'a helper that drops tests',
      code: "async function make() { await f(); it('a', () => {}); }\ndescribe('s', () => { make(); });",
      errors: [{ messageId: 'helper' }],
    },
    {
      name: 'an awaited helper that drops tests',
      code: "const make = async () => { await f(); it('a', () => {}); };\ndescribe('s', async () => { await make(); });",
      errors: [{ messageId: 'helper' }],
    },
    {
      name: 'a second await of a helper',
      code: "async function make() { await f(); it('a', () => {}); }\ndescribe('s', async () => { await g(); await make(); });",
      errors: [{ messageId: 'dropped' }],
    },
    {
      name: 'a suite callback passed by name',
      code: "async function suite() { it('a', () => {}); }\ndescribe('s', suite);",
      errors: [{ messageId: 'removeAsync' }],
    },
  ],
});
