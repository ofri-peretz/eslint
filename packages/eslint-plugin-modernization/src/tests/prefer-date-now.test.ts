import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferDateNow } from '../rules/prefer-date-now';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('prefer-date-now', preferDateNow, {
  valid: [
    { name: 'Date.now', code: 'const t = Date.now();' },
    {
      name: 'new Date with argument',
      code: 'const t = new Date(value).getTime();',
    },
    { name: 'new Date as value', code: 'const d = new Date();' },
    { name: 'toISOString', code: 'const s = new Date().toISOString();' },
    { name: 'unary minus', code: 'const n = -new Date();' },
    { name: 'Number of a string', code: 'const n = Number(value);' },
    {
      name: 'Number of dated argument',
      code: 'const n = Number(new Date(value));',
    },
    { name: 'getTime on a variable', code: 'const t = date.getTime();' },
  ],
  invalid: [
    {
      name: 'getTime',
      code: 'const t = new Date().getTime();',
      output: 'const t = Date.now();',
      errors: [{ messageId: 'preferDateNow' }],
    },
    {
      name: 'valueOf',
      code: 'const t = new Date().valueOf();',
      output: 'const t = Date.now();',
      errors: [{ messageId: 'preferDateNow' }],
    },
    {
      name: 'unary plus',
      code: 'const t = +new Date();',
      output: 'const t = Date.now();',
      errors: [{ messageId: 'preferDateNow' }],
    },
    {
      name: 'Number wrapper',
      code: 'const t = Number(new Date());',
      output: 'const t = Date.now();',
      errors: [{ messageId: 'preferDateNow' }],
    },
    {
      name: 'inside arithmetic',
      code: 'const elapsed = new Date().getTime() - start;',
      output: 'const elapsed = Date.now() - start;',
      errors: [{ messageId: 'preferDateNow' }],
    },
  ],
});
