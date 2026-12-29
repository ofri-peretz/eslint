import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noUnexplainedTestSkip } from '../rules/no-unexplained-test-skip';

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

ruleTester.run('no-unexplained-test-skip', noUnexplainedTestSkip, {
  valid: [
    {
      name: 'a comment next to the skip explains it',
      code: "import { expect, it, describe, test } from '@jest/globals';\n// Flaky until the clock is faked\nit.skip('a', () => {});",
    },
    {
      name: 'a conditional playwright skip carries its reason',
      code: "import { test, expect } from '@playwright/test';\ntest.skip(isWebkit, 'no clipboard');",
    },
    {
      name: 'a running test is not skipped',
      code: "import { expect, it, describe, test } from '@jest/globals';\nit('a', () => {});",
    },
  ],
  invalid: [
    {
      name: 'a bare it.skip is forgotten',
      code: "import { expect, it, describe, test } from '@jest/globals';\nit.skip('a', () => {});",
      errors: [{ messageId: 'unexplained' }],
    },
    {
      name: 'xdescribe disables a whole suite',
      code: "xdescribe('s', () => {});",
      errors: [{ messageId: 'unexplained' }],
    },
    {
      name: 'node test skip option without a reason',
      code: "import test from 'node:test';\ntest('a', { skip: true }, () => {});",
      errors: [{ messageId: 'unexplained' }],
    },
    {
      name: 'node t.skip() without a reason',
      code: "import test from 'node:test';\ntest('a', (t) => { t.skip(); });",
      errors: [{ messageId: 'unexplained' }],
    },
    {
      name: 'an empty skip reason',
      code: "import { test } from 'node:test';\ntest('a', (t) => { t.skip(''); });",
      errors: [{ messageId: 'unexplained' }],
    },
    {
      name: 'an empty skip option',
      code: "import { test } from 'node:test';\ntest('a', { skip: '' }, () => {});",
      errors: [{ messageId: 'unexplained' }],
    },
  ],
});
