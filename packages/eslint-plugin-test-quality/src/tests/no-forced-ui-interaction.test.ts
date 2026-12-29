import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noForcedUiInteraction } from '../rules/no-forced-ui-interaction';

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

ruleTester.run('no-forced-ui-interaction', noForcedUiInteraction, {
  valid: [
    {
      name: 'an ordinary click keeps the actionability checks',
      code: "cy.get('a').click();",
    },
    {
      name: 'force: false keeps the checks',
      code: "cy.get('a').click({ force: false });",
    },
    {
      name: 'an unrelated object with force is user code',
      code: "import { test, expect } from '@playwright/test';\nawait repo.check({ force: true });",
    },
    {
      name: 'force on a plain object',
      code: 'a.b.click({ force: true });',
    },
    {
      name: 'a computed method',
      code: "import { test, expect } from '@playwright/test';\nawait page[m]({ force: true });",
    },
    {
      name: 'a non object option',
      code: "cy.get('a').click(options);",
    },
    {
      name: 'a plain function',
      code: 'click({ force: true });',
    },
    {
      name: 'an unknown receiver',
      code: '(a || b).click({ force: true });',
    },
    {
      name: 'a factory result',
      code: 'const x = make(); x.click({ force: true });',
    },
    {
      name: 'a destructured name',
      code: 'const { x } = y; x.click({ force: true });',
    },
    {
      name: 'a member of a local value',
      code: 'const w = make(); w.field.click({ force: true });',
    },
  ],
  invalid: [
    {
      name: 'cy click with force skips the checks',
      code: "cy.get('a').click({ force: true });",
      errors: [{ messageId: 'forced' }],
    },
    {
      name: 'cy type takes its options second',
      code: "cy.get('a').type('x', { force: true });",
      errors: [{ messageId: 'forced' }],
    },
    {
      name: 'a playwright locator click with force skips the checks',
      code: "import { test, expect } from '@playwright/test';\nconst submit = page.getByRole('button');\nawait submit.click({ force: true });",
      errors: [{ messageId: 'forced' }],
    },
    {
      name: 'a page method',
      code: "import { test, expect } from '@playwright/test';\nawait page.click('a', { force: true });",
      errors: [{ messageId: 'forced' }],
    },
    {
      name: 'a chained locator',
      code: "import { test, expect } from '@playwright/test';\nawait page.locator('a').first().click({ force: true });",
      errors: [{ messageId: 'forced' }],
    },
    {
      name: 'an awaited locator',
      code: "async function f() { const b = await page.locator('x'); await b.click({ force: true }); }",
      errors: [{ messageId: 'forced' }],
    },
  ],
});
