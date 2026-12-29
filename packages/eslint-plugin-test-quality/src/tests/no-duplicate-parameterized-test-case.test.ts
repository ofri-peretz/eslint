import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noDuplicateParameterizedTestCase } from '../rules/no-duplicate-parameterized-test-case';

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
  'no-duplicate-parameterized-test-case',
  noDuplicateParameterizedTestCase,
  {
    valid: [
      {
        name: 'distinct rows each add a case',
        code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit.each([[1, 2], [2, 3]])('%s', (a, b) => {});",
      },
      {
        name: 'a computed table is unknown',
        code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit.each(rows)('%s', (a) => {});",
      },
      {
        name: 'spread rows are unknown',
        code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit.each([...rows, ...rows])('%s', () => {});",
      },
      {
        name: 'holes are not rows',
        code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit.each([, ,])('%s', () => {});",
      },
    ],
    invalid: [
      {
        name: 'a repeated row runs the same case twice',
        code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit.each([[1, 2], [1, 2]])('%s', (a, b) => {});",
        errors: [{ messageId: 'duplicate' }],
        output:
          "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit.each([[1, 2]])('%s', (a, b) => {});",
      },
      {
        name: 'a repeated scalar row on one line',
        code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\ntest.each([1,1])('%s', () => {});",
        errors: [{ messageId: 'duplicate' }],
        output:
          "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\ntest.each([1])('%s', () => {});",
      },
      {
        name: 'a parenthesized duplicate',
        code: "it.each([a, (a)])('%s', (x) => {});",
        errors: [{ messageId: 'duplicate' }],
        output: null,
      },
    ],
  },
);
