import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noNetworkidleWait } from '../rules/no-networkidle-wait';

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

ruleTester.run('no-networkidle-wait', noNetworkidleWait, {
  valid: [
    {
      name: 'waiting for load is a defined event',
      code: "import { test, expect } from '@playwright/test';\nawait page.waitForLoadState('load');",
    },
    {
      name: 'goto without waitUntil is fine',
      code: "import { test, expect } from '@playwright/test';\nawait page.goto('/a');",
    },
    {
      name: 'no state given',
      code: 'page.waitForLoadState();',
    },
    {
      name: 'an unknown receiver',
      code: "(a || b).goto('x', { waitUntil: 'networkidle' });",
    },
    {
      name: 'a spread of options',
      code: "page.goto('x', ...rest);",
    },
    {
      name: 'options that are not an object',
      code: "page.goto('x', 'y');",
    },
    {
      name: 'a method without options',
      code: "page.click('x');",
    },
    {
      name: 'a plain call and a literal receiver',
      code: "import { test } from '@playwright/test';\ngoto(u, { waitUntil: 'networkidle' });",
    },
    {
      name: 'a literal receiver without playwright',
      code: "[a].goto(u, { waitUntil: 'networkidle' });",
    },
  ],
  invalid: [
    {
      name: 'waitForLoadState networkidle says nothing about the UI',
      code: "import { test, expect } from '@playwright/test';\nawait page.waitForLoadState('networkidle');",
      errors: [{ messageId: 'networkidle' }],
    },
    {
      name: 'goto waitUntil networkidle is the same wait',
      code: "import { test, expect } from '@playwright/test';\nawait page.goto('/a', { waitUntil: 'networkidle' });",
      errors: [{ messageId: 'networkidle' }],
    },
    {
      name: 'any receiver in a playwright file',
      code: "import { expect, test } from '@playwright/test';\npopup.waitForLoadState('networkidle');",
      errors: [{ messageId: 'networkidle' }],
    },
  ],
});
