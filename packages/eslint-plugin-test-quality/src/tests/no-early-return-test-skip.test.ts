import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noEarlyReturnTestSkip } from '../rules/no-early-return-test-skip';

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

ruleTester.run('no-early-return-test-skip', noEarlyReturnTestSkip, {
  valid: [
    {
      name: 'a return after the assertions skips nothing',
      code: "import { expect, it, describe, test } from '@jest/globals';\nit('a', () => { expect(x).toBe(1); return; });",
    },
    {
      name: 'a conditional return that follows an assertion is not a skip',
      code: "import { expect, it, describe, test } from '@jest/globals';\nit('a', () => { expect(x).toBe(1); if (y) return; expect(y).toBe(2); });",
    },
    {
      name: 'an explicit skip is reported by the runner',
      code: "import { expect, it, describe, test } from '@jest/globals';\nit.skip('a', () => { expect(x).toBe(1); });",
    },
    {
      name: 'a return with a value is not a bare skip',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', () => { if (x) return f(); assert.ok(1); });",
    },
    {
      name: 'a guard block doing work is not a skip',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', () => { if (x) { log(); return; } assert.ok(1); });",
    },
    {
      name: 'jest globals have no runtime skip',
      code: "import 'vitest';\nimport { test } from '@jest/globals';\ntest('a', () => { if (x) return; assert.ok(1); });",
    },
    {
      name: 'parameterized tests are left alone',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit.each([1])('a', (x) => { if (x) return; assert.ok(1); });",
    },
    {
      name: 'an if with else is a branch',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', () => { if (x) return; else f(); assert.ok(1); });",
    },
  ],
  invalid: [
    {
      name: 'returning before any assertion makes the test pass vacuously',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', () => { if (!process.env.CI) return; expect(x).toBe(1); });",
      errors: [{ messageId: 'earlyReturn' }],
    },
    {
      name: 'mocha hides the skip the same way',
      code: "import { it } from 'mocha';\nimport { expect, assert } from 'chai';\nit('a', function () { if (win) { return; } expect(x).to.equal(1); });",
      errors: [
        {
          messageId: 'earlyReturn',
          suggestions: [
            {
              messageId: 'suggestSkip',
              output:
                "import { it } from 'mocha';\nimport { expect, assert } from 'chai';\nit('a', function () { if (win) { this.skip(); } expect(x).to.equal(1); });",
            },
          ],
        },
      ],
    },
    {
      name: 'node test has t.skip',
      code: "import { it } from 'node:test';\nit('a', (t) => { if (x) return; assert.ok(1); });",
      errors: [
        {
          messageId: 'earlyReturn',
          suggestions: [
            {
              messageId: 'suggestSkip',
              output:
                "import { it } from 'node:test';\nit('a', (t) => { if (x) { t.skip(); return; } assert.ok(1); });",
            },
          ],
        },
      ],
    },
    {
      name: 'vitest context has skip',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', (ctx) => { if (x) return; assert.ok(1); });",
      errors: [
        {
          messageId: 'earlyReturn',
          suggestions: [
            {
              messageId: 'suggestSkip',
              output:
                "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', (ctx) => { if (x) { ctx.skip(); } assert.ok(1); });",
            },
          ],
        },
      ],
    },
    {
      name: 'vitest destructured skip is used',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', ({ skip }) => { if (x) return; assert.ok(1); });",
      errors: [
        {
          messageId: 'earlyReturn',
          suggestions: [
            {
              messageId: 'suggestSkip',
              output:
                "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', ({ skip }) => { if (x) { skip(); } assert.ok(1); });",
            },
          ],
        },
      ],
    },
    {
      name: 'vitest without context uses skipIf',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', () => {\n  if (x) return; assert.ok(1);\n});",
      errors: [{ messageId: 'earlyReturn' }],
    },
    {
      name: 'playwright has test.skip',
      code: "import { test } from '@playwright/test';\ntest('a', async () => { if (x) return; assert.ok(1); });",
      errors: [
        {
          messageId: 'earlyReturn',
          suggestions: [
            {
              messageId: 'suggestSkip',
              output:
                "import { test } from '@playwright/test';\ntest('a', async () => { test.skip(x); assert.ok(1); });",
            },
          ],
        },
      ],
    },
    {
      name: 'bun has skipIf',
      code: "import { it } from 'bun:test';\nit('a', () => { if (x) { return; } assert.ok(1); });",
      errors: [
        {
          messageId: 'earlyReturn',
          suggestions: [
            {
              messageId: 'suggestSkip',
              output:
                "import { it } from 'bun:test';\nit.skipIf(x)('a', () => { assert.ok(1); });",
            },
          ],
        },
      ],
    },
    {
      name: 'mocha arrows get no suggestion',
      code: "import { it } from 'mocha';\nit('a', () => { if (x) return; assert.ok(1); });",
      errors: [{ messageId: 'earlyReturn' }],
    },
    {
      name: 'node test without a context gets no suggestion',
      code: "import { it } from 'node:test';\nit('a', () => { if (x) return; assert.ok(1); });",
      errors: [{ messageId: 'earlyReturn' }],
    },
    {
      name: 'vitest destructuring without skip gets no suggestion',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', ({ expect }) => { if (x) return; assert.ok(1); });",
      errors: [{ messageId: 'earlyReturn' }],
    },
    {
      name: 'a bun test with a parameter gets no suggestion',
      code: "import { test } from 'bun:test';\ntest('a', (x) => { if (!x) return; expect(x).toBe(1); });",
      errors: [{ messageId: 'earlyReturn' }],
    },
    {
      name: 'a bun modifier gets no suggestion',
      code: "import { test } from 'bun:test';\ntest.only('a', () => { if (!x) return; expect(x).toBe(1); });",
      errors: [{ messageId: 'earlyReturn' }],
    },
  ],
});
