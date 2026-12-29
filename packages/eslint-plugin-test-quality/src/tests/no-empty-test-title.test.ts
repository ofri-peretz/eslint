import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noEmptyTestTitle } from '../rules/no-empty-test-title';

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

ruleTester.run('no-empty-test-title', noEmptyTestTitle, {
  valid: [
    {
      name: 'a title says what is verified',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('adds', () => {});",
    },
    {
      name: 'a test without a callback has no title to check',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit();",
    },
    {
      name: 'a named suite is identifiable in the report',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\ndescribe('math', () => {});",
    },
  ],
  invalid: [
    {
      name: 'an empty title says nothing in the report',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('', () => {});",
      errors: [{ messageId: 'emptyTitle' }],
    },
    {
      name: 'a blank suite title says nothing either',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\ndescribe('  ', () => {});",
      errors: [{ messageId: 'emptyTitle' }],
    },
    {
      name: 'an empty template literal title says nothing',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit(``, () => {});",
      errors: [{ messageId: 'emptyTitle' }],
    },
  ],
});
