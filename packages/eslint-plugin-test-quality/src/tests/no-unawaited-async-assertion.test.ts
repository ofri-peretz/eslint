import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noUnawaitedAsyncAssertion } from '../rules/no-unawaited-async-assertion';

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

ruleTester.run('no-unawaited-async-assertion', noUnawaitedAsyncAssertion, {
  valid: [
    {
      name: 'an awaited rejects assertion is checked',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', async () => { await expect(f()).rejects.toThrow(); });",
    },
    {
      name: 'a returned resolves assertion is checked',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', () => { return expect(f()).resolves.toBe(1); });",
    },
    {
      name: 'a synchronous matcher needs no await',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', () => { expect(f()).toBe(1); });",
    },
    {
      name: 'a generic playwright matcher is synchronous',
      code: "import { test, expect } from '@playwright/test';\ntest('a', async () => { expect(1).toBe(1); });",
    },
    {
      name: 'a test with a done callback signals completion itself',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', (done) => { expect(f()).resolves.toBe(1).then(done); });",
    },
    {
      name: 'a plain call',
      code: "it('a', async () => { save(); });",
    },
    {
      name: 'expectAsync alone',
      code: "it('a', async () => { expectAsync(p); });",
    },
    {
      name: 'a logical statement',
      code: "it('a', async () => { a && b(); });",
    },
    {
      name: 'an optional call',
      code: "it('a', async () => { a?.b(); });",
    },
    {
      name: 'a matcher that is not web first',
      code: "import { expect, test } from '@playwright/test';\nit('a', async () => { expect(a).toBe(1); });",
    },
    {
      name: 'a web first name without playwright',
      code: "it('a', async () => { expect(a).toBeVisible(); });",
    },
    {
      name: 'a web first name of another library',
      code: "import { expect } from 'vitest';\nit('a', async () => { expect(a).toBeVisible(); });",
    },
  ],
  invalid: [
    {
      name: 'a floating rejects assertion may finish after the test',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', async () => { expect(f()).rejects.toThrow(); });",
      errors: [{ messageId: 'unawaited' }],
    },
    {
      name: 'a floating resolves assertion may finish after the test',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', () => { expect(f()).resolves.toBe(1); });",
      errors: [{ messageId: 'unawaited' }],
    },
    {
      name: 'a floating assertion inside a block',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', async () => { { expect(f()).resolves.toBe(1); } });",
      errors: [{ messageId: 'unawaited' }],
    },
    {
      name: 'a floating assertion inside an if',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', async () => { if (x) expect(f()).resolves.toBe(1); else expect(f()).resolves.toBe(1); });",
      errors: [{ messageId: 'unawaited' }, { messageId: 'unawaited' }],
    },
    {
      name: 'a floating assertion inside a for loop',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', async () => { for (;x;) expect(f()).resolves.toBe(1); });",
      errors: [{ messageId: 'unawaited' }],
    },
    {
      name: 'a floating assertion inside a for of loop',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', async () => { for (const a of b) expect(f()).resolves.toBe(1); });",
      errors: [{ messageId: 'unawaited' }],
    },
    {
      name: 'a floating assertion inside a while loop',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', async () => { while (x) expect(f()).resolves.toBe(1); });",
      errors: [{ messageId: 'unawaited' }],
    },
    {
      name: 'a floating assertion inside a label',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', async () => { l: expect(f()).resolves.toBe(1); });",
      errors: [{ messageId: 'unawaited' }],
    },
    {
      name: 'a floating assertion inside a switch case',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', async () => { switch (x) { case 1: expect(f()).resolves.toBe(1); } });",
      errors: [{ messageId: 'unawaited' }],
    },
    {
      name: 'a floating assertion inside a try block',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nit('a', async () => { try { expect(f()).resolves.toBe(1); } catch {} });",
      errors: [{ messageId: 'unawaited' }],
    },
    {
      name: 'assert.rejects floats too',
      code: "import assert from 'node:assert';\nimport { it } from 'node:test';\nit('a', async () => { assert.rejects(f()); });",
      errors: [{ messageId: 'unawaited' }],
    },
    {
      name: 'a web first playwright assertion floats',
      code: "import { test, expect } from '@playwright/test';\ntest('a', async ({ page }) => { expect(page.locator('a')).toBeVisible(); });",
      errors: [{ messageId: 'unawaited' }],
    },
    {
      name: 'an if without else',
      code: "it('a', async () => { if (a) assert.rejects(p); });",
      errors: [{ messageId: 'unawaited' }],
    },
    {
      name: 'doesNotReject',
      code: "it('a', async () => { assert.doesNotReject(p); });",
      errors: [{ messageId: 'unawaited' }],
    },
    {
      name: 'expectAsync',
      code: "it('a', async () => { expectAsync(p).toBeResolved(); });",
      errors: [{ messageId: 'unawaited' }],
    },
    {
      name: 'a chai chain under rejects',
      code: "it('a', async () => { expect(p).rejects.to.be.a('x'); });",
      errors: [{ messageId: 'unawaited' }],
    },
    {
      name: 'a negated resolves',
      code: "it('a', async () => { expect(p).resolves.not.toBe(1); });",
      errors: [{ messageId: 'unawaited' }],
    },
    {
      name: 'an optional matcher call',
      code: "it('a', async () => { expect(p).resolves.toBe?.(1); });",
      errors: [{ messageId: 'unawaited' }],
    },
    {
      name: 'a required playwright expect',
      code: "const { test } = require('@playwright/test');\nit('a', async () => { expect(a).toBeVisible(); });",
      errors: [{ messageId: 'unawaited' }],
    },
  ],
});
