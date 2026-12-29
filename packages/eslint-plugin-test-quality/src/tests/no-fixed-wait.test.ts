import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noFixedWait } from '../rules/no-fixed-wait';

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

ruleTester.run('no-fixed-wait', noFixedWait, {
  valid: [
    {
      name: 'waiting on an alias waits for the event',
      code: "cy.wait('@users');",
    },
    {
      name: 'a locator wait is conditional',
      code: "await page.waitForSelector('a');",
    },
    {
      name: 'a value the rule cannot read is unknown',
      code: 'cy.wait(delay());',
    },
    {
      name: 'a negative value is not a wait',
      code: 'cy.wait(-x);',
    },
  ],
  invalid: [
    {
      name: 'a numeric cy.wait is a guess about timing',
      code: 'cy.wait(5000);',
      errors: [{ messageId: 'fixedWait' }],
    },
    {
      name: 'a const number is the same guess',
      code: "const ms = 100;\ncy.get('a').wait(ms);",
      errors: [{ messageId: 'fixedWait' }],
    },
    {
      name: 'page.waitForTimeout is a fixed delay',
      code: 'await page.waitForTimeout(1000);',
      errors: [{ messageId: 'fixedWait' }],
    },
    {
      name: 'this.page is a page',
      code: 'await this.page.waitForTimeout(5);',
      errors: [{ messageId: 'fixedWait' }],
    },
  ],
});
