import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noLayoutTable } from '../rules/no-layout-table';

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

ruleTester.run('no-layout-table', noLayoutTable, {
  valid: [
    {
      name: 'should allow a table with no role',
      code: '<table><tr><td /></tr></table>',
    },
    { name: 'should allow an empty role', code: '<table role="" />' },
    {
      name: 'should allow a role that is not presentational',
      code: '<table role="grid" />',
    },
    {
      name: 'should allow a namespaced attribute that is not role',
      code: '<table custom:role="none" />',
    },
    {
      name: 'should allow a role the file cannot know',
      code: '<table role={role} />',
    },
    {
      name: 'should leave a presentational role on another element alone',
      code: '<div role="presentation" />',
    },
    { name: 'should leave a component alone', code: '<Table role="none" />' },
  ],
  invalid: [
    {
      name: 'should report role presentation',
      code: '<table role="presentation" />',
      errors: [{ messageId: 'layoutTable' }],
    },
    {
      name: 'should report role none',
      code: '<table role="none" />',
      errors: [{ messageId: 'layoutTable' }],
    },
    {
      name: 'should report the role whatever its case',
      code: '<table role="None" />',
      errors: [{ messageId: 'layoutTable' }],
    },
    {
      name: 'should report a braced role',
      code: '<table role={"presentation"} />',
      errors: [{ messageId: 'layoutTable' }],
    },
  ],
});
