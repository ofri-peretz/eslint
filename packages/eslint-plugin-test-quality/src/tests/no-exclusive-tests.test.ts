import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noExclusiveTests } from '../rules/no-exclusive-tests';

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

ruleTester.run('no-exclusive-tests', noExclusiveTests, {
  valid: [
    {
      name: 'a plain test runs with all the others',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', () => {});",
    },
    {
      name: 'only() on user code is not a runner',
      code: "schema.only('a');",
    },
    {
      name: 'only that is not called',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nconst x = it.only;",
    },
    {
      name: 'only on an unrelated global',
      code: "page.only('a');",
    },
    {
      name: 'a computed access',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit['skip']('a', () => {});",
    },
    {
      name: 'a renamed import is not matched by name',
      code: "import { 'it' as t } from 'vitest';\nt.only('a', () => {});",
    },
    {
      name: 'a local factory result',
      code: "const test = make();\ntest.only('a', () => {});",
    },
    {
      name: 'a local value without a call',
      code: "const it = {};\nit.only('a', () => {});",
    },
    {
      name: 'a local computed call',
      code: "const it = a[b]();\nit.only('a', () => {});",
    },
    {
      name: 'a computed object',
      code: 'a[b].only(1);',
    },
    {
      name: 'only passed as a value',
      code: 'run(it.only);',
    },
  ],
  invalid: [
    {
      name: 'it.only silently drops every other test',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit.only('a', () => {});",
      errors: [
        {
          messageId: 'exclusive',
          suggestions: [
            {
              messageId: 'removeOnly',
              output:
                "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', () => {});",
            },
          ],
        },
      ],
    },
    {
      name: 'describe.only drops the other suites',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\ndescribe.only('s', () => {});",
      errors: [
        {
          messageId: 'exclusive',
          suggestions: [
            {
              messageId: 'removeOnly',
              output:
                "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\ndescribe('s', () => {});",
            },
          ],
        },
      ],
    },
    {
      name: 'a tagged template table',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit.only.each`a\n${1}`('a', () => {});",
      errors: [
        {
          messageId: 'exclusive',
          suggestions: [
            {
              messageId: 'removeOnly',
              output:
                "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit.each`a\n${1}`('a', () => {});",
            },
          ],
        },
      ],
    },
    {
      name: 'a modifier after only',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit.only.each([1])('a', () => {});",
      errors: [
        {
          messageId: 'exclusive',
          suggestions: [
            {
              messageId: 'removeOnly',
              output:
                "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit.each([1])('a', () => {});",
            },
          ],
        },
      ],
    },
    {
      name: 'context.only',
      code: "context.only('s', () => {});",
      errors: [
        {
          messageId: 'exclusive',
          suggestions: [
            { messageId: 'removeOnly', output: "context('s', () => {});" },
          ],
        },
      ],
    },
    {
      name: 'a runner re-exported by a local helper',
      code: "import { it } from './x';\nit.only('a', () => {});",
      errors: [
        {
          messageId: 'exclusive',
          suggestions: [
            {
              messageId: 'removeOnly',
              output: "import { it } from './x';\nit('a', () => {});",
            },
          ],
        },
      ],
    },
    {
      name: 'a destructured require',
      code: "const { it } = require('vitest');\nit.only('a', () => {});",
      errors: [
        {
          messageId: 'exclusive',
          suggestions: [
            {
              messageId: 'removeOnly',
              output: "const { it } = require('vitest');\nit('a', () => {});",
            },
          ],
        },
      ],
    },
    {
      name: 'a member of a require',
      code: "const it = require('vitest').it;\nit.only('a', () => {});",
      errors: [
        {
          messageId: 'exclusive',
          suggestions: [
            {
              messageId: 'removeOnly',
              output: "const it = require('vitest').it;\nit('a', () => {});",
            },
          ],
        },
      ],
    },
    {
      name: 'a whole require',
      code: "const test = require('node:test');\ntest.only('a', () => {});",
      errors: [
        {
          messageId: 'exclusive',
          suggestions: [
            {
              messageId: 'removeOnly',
              output:
                "const test = require('node:test');\ntest('a', () => {});",
            },
          ],
        },
      ],
    },
    {
      name: 'an import equals',
      code: "import test = require('node:test');\ntest.only('a', () => {});",
      errors: [
        {
          messageId: 'exclusive',
          suggestions: [
            {
              messageId: 'removeOnly',
              output:
                "import test = require('node:test');\ntest('a', () => {});",
            },
          ],
        },
      ],
    },
    {
      name: 'an extended test',
      code: "import { test as base } from '@playwright/test';\nconst test = base.extend({});\ntest.only('a', () => {});",
      errors: [
        {
          messageId: 'exclusive',
          suggestions: [
            {
              messageId: 'removeOnly',
              output:
                "import { test as base } from '@playwright/test';\nconst test = base.extend({});\ntest('a', () => {});",
            },
          ],
        },
      ],
    },
    {
      name: 'a playwright describe',
      code: "import { test } from '@playwright/test';\ntest.describe.only('a', () => {});",
      errors: [
        {
          messageId: 'exclusive',
          suggestions: [
            {
              messageId: 'removeOnly',
              output:
                "import { test } from '@playwright/test';\ntest.describe('a', () => {});",
            },
          ],
        },
      ],
    },
    {
      name: 'a number title',
      code: 'it.only(1, () => {});',
      errors: [
        {
          messageId: 'exclusive',
          suggestions: [
            { messageId: 'removeOnly', output: 'it(1, () => {});' },
          ],
        },
      ],
    },
    {
      name: 'a template title',
      code: 'it.only(`a`, () => {});',
      errors: [
        {
          messageId: 'exclusive',
          suggestions: [
            { messageId: 'removeOnly', output: 'it(`a`, () => {});' },
          ],
        },
      ],
    },
  ],
});
