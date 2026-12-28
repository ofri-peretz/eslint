import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noThisAssignment } from './no-this-assignment';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('no-this-assignment', noThisAssignment, {
  valid: [
    {
      name: 'accepts: member',
      code: 'const a = this.b;',
    },
    {
      name: 'accepts: destructured',
      code: 'const { a } = this;',
    },
    {
      name: 'accepts: property target',
      code: 'a.b = this;',
    },
    {
      name: 'accepts: declared only',
      code: 'let a;',
    },
  ],
  invalid: [
    {
      name: 'reports: default parameter assignment',
      code: 'function f() { var me = this; return me; }',
      errors: [{ messageId: 'thisAssigned' }],
    },
    {
      name: 'reports: declaration',
      code: 'const self = this;',
      errors: [{ messageId: 'thisAssigned' }],
    },
    {
      name: 'reports: assignment',
      code: 'let that; that = this;',
      errors: [{ messageId: 'thisAssigned' }],
    },
  ],
});
