import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { requireHooksBeforeTestCases } from '../rules/require-hooks-before-test-cases';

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

ruleTester.run('require-hooks-before-test-cases', requireHooksBeforeTestCases, {
  valid: [
    {
      name: 'hooks above the tests read in execution order',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\ndescribe('s', () => { beforeAll(() => {}); afterAll(() => {}); it('a', () => {}); });",
    },
    {
      name: 'a suite with one hook only is fine',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\ndescribe('s', () => { beforeEach(() => {}); it('a', () => {}); });",
    },
    {
      name: 'a suite without tests',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\ndescribe('s', () => { beforeEach(() => {}); });",
    },
    {
      name: 'other statements are not hooks',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\ndescribe('s', () => { const x = 1; setup(); beforeEach(() => {}); it('a', () => {}); });",
    },
  ],
  invalid: [
    {
      name: 'a hook written after a test reads as if it ran later',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\ndescribe('s', () => { it('a', () => {}); beforeEach(() => {}); });",
      errors: [{ messageId: 'moveBeforeHook' }],
    },
    {
      name: 'after hooks split around the tests',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\ndescribe('s', () => { afterAll(() => {}); it('a', () => {}); afterEach(() => {}); });",
      errors: [{ messageId: 'groupAfterHook' }],
    },
    {
      name: 'two top after hooks and one bottom',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\ndescribe('s', () => { afterAll(() => {}); afterAll(() => {}); it('a', () => {}); afterEach(() => {}); });",
      errors: [{ messageId: 'groupAfterHook' }],
    },
    {
      name: 'an after hook between tests',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\ndescribe('s', () => { it('a', () => {}); afterAll(() => {}); it('a', () => {}); });",
      errors: [{ messageId: 'moveAfterHook' }],
    },
    {
      name: 'the smaller group of after hooks moves',
      code: "describe('a', () => { after(a); it('b', f); after(c); after(d); });",
      errors: [{ messageId: 'groupAfterHook' }],
    },
  ],
});
