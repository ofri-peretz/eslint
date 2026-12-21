import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { consistentDateClone } from '../../rules/conventions/consistent-date-clone';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('consistent-date-clone', consistentDateClone, {
  valid: [
    { name: 'accepts: new Date(d)', code: 'new Date(d)' },
    { name: 'accepts: new Date()', code: 'new Date()' },
    {
      name: 'accepts: new Date(d.getTime(), 1)',
      code: 'new Date(d.getTime(), 1)',
    },
    { name: 'accepts: new Date(d.getTime(1))', code: 'new Date(d.getTime(1))' },
    { name: 'accepts: new Date(d?.getTime())', code: 'new Date(d?.getTime())' },
    {
      name: 'accepts: new Date(d.getTime?.())',
      code: 'new Date(d.getTime?.())',
    },
    { name: 'accepts: new Date(d.valueOf())', code: 'new Date(d.valueOf())' },
    { name: 'accepts: new Foo(d.getTime())', code: 'new Foo(d.getTime())' },
    { name: 'accepts: Date(d.getTime())', code: 'Date(d.getTime())' },
    { name: 'accepts: new Date(getTime())', code: 'new Date(getTime())' },
  ],
  invalid: [
    {
      name: 'reports: new Date(d["getTime"]())',
      code: 'new Date(d["getTime"]())',
      output: 'new Date(d)',
      errors: [{ messageId: 'unnecessaryGetTime' }],
    },
    {
      name: 'reports: new Date(d.getTime())',
      code: 'new Date(d.getTime())',
      output: 'new Date(d)',
      errors: [{ messageId: 'unnecessaryGetTime' }],
    },
    {
      name: 'reports: new Date(a.b.getTime())',
      code: 'new Date(a.b.getTime())',
      output: 'new Date(a.b)',
      errors: [{ messageId: 'unnecessaryGetTime' }],
    },
    {
      name: 'reports: new Date(d /* keep */.getTime())',
      code: 'new Date(d /* keep */.getTime())',
      output: null,
      errors: [{ messageId: 'unnecessaryGetTime' }],
    },
  ],
});
