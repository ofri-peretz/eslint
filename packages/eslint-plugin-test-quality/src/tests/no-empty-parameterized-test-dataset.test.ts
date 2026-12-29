import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noEmptyParameterizedTestDataset } from '../rules/no-empty-parameterized-test-dataset';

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

ruleTester.run(
  'no-empty-parameterized-test-dataset',
  noEmptyParameterizedTestDataset,
  {
    valid: [
      {
        name: 'a table with rows produces tests',
        code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit.each([1])('%s', (a) => {});",
      },
      {
        name: 'a table filled elsewhere is unknown',
        code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nconst rows = [];\nrows.push(1);\nit.each(rows)('%s', (a) => {});",
      },
      {
        name: 'an imported table is unknown',
        code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nimport rows from './r';\nit.each(rows)('%s', () => {});",
      },
      {
        name: 'a reassigned table is unknown',
        code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nlet rows = [];\nrows = [1];\nit.each(rows)('%s', () => {});",
      },
      {
        name: 'a mapped table is unknown',
        code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit.each(a.map(f))('%s', () => {});",
      },
      {
        name: 'a table declared without a value',
        code: "let rows; it.each(rows)('%s', f);",
      },
      {
        name: 'a spread table',
        code: "it.each(...rows)('t', f);",
      },
      {
        name: 'a curried call that is not a table',
        code: "it.skip(x)('t', f); foo.each([])('t', f);",
      },
    ],
    invalid: [
      {
        name: 'an empty table silently produces no test',
        code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit.each([])('%s', (a) => {});",
        errors: [{ messageId: 'emptyDataset' }],
      },
      {
        name: 'an empty const table',
        code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nconst rows = [];\nit.each(rows)('%s', () => {});",
        errors: [{ messageId: 'emptyDataset' }],
      },
      {
        name: 'an empty table on a suite produces no suite',
        code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\ndescribe.each([])('%s', (a) => {});",
        errors: [{ messageId: 'emptyDataset' }],
      },
    ],
  },
);
