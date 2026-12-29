import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noNestedVitestMock } from '../rules/no-nested-vitest-mock';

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

ruleTester.run('no-nested-vitest-mock', noNestedVitestMock, {
  valid: [
    {
      name: 'a top level vi.mock is where it runs',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nvi.mock('./a');",
    },
    {
      name: 'vi.doMock is the runtime form',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nbeforeEach(() => { vi.doMock('./a'); });",
    },
    {
      name: 'another member of a namespace',
      code: "function f() { x.other.mock('a'); }",
    },
    {
      name: 'a call result',
      code: "function f() { g().mock('a'); }",
    },
    {
      name: 'other mock members',
      code: "function f() { foo.bar.mock('m'); make().vi.mock('m'); this.mock('m'); }",
    },
    {
      name: 'a member of another module',
      code: "import x from 'y';\nfunction f() { x.vi.mock('m'); }",
    },
  ],
  invalid: [
    {
      name: 'vi.mock inside a test is hoisted out of it',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', () => { vi.mock('./a'); });",
      errors: [{ messageId: 'nested' }],
    },
    {
      name: 'the global vi is the same',
      code: "describe('s', () => { vi.mock('./a'); });",
      errors: [{ messageId: 'nested' }],
    },
    {
      name: 'through a vitest namespace',
      code: "import * as v from 'vitest';\nfunction f() { v.vi.mock('m'); }",
      errors: [{ messageId: 'nested' }],
    },
  ],
});
