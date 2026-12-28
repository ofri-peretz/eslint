import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noArrayReduce } from './no-array-reduce';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('no-array-reduce', noArrayReduce, {
  valid: [
    {
      name: 'accepts: simple sum',
      code: 'a.reduce((s, x) => s + x, 0);',
    },
    {
      name: 'accepts: other method',
      code: 'a.map(f);',
    },
    {
      name: 'accepts: plain call',
      code: 'reduce(f);',
    },
    {
      name: 'accepts: no arguments',
      code: 'a.reduce();',
    },
    {
      name: 'accepts: literal',
      code: 'a.reduce("x");',
    },
    {
      name: 'accepts: three arguments',
      code: 'a.reduce(f, 1, 2);',
    },
    {
      name: 'accepts: call of other',
      code: 'f.call(a, b);',
    },
  ],
  invalid: [
    {
      name: 'reports: named callback',
      code: 'a.reduce(f, 0);',
      errors: [{ messageId: 'reduce' }],
    },
    {
      name: 'reports: right',
      code: 'a.reduceRight((s, x) => { return s; });',
      errors: [{ messageId: 'reduce' }],
    },
    {
      name: 'reports: borrowed',
      code: '[].reduce.call(a, f);',
      errors: [{ messageId: 'reduce' }],
    },
    {
      name: 'reports: strict',
      code: 'a.reduce((s, x) => s + x);',
      options: [{ allowSimpleOperations: false }],
      errors: [{ messageId: 'reduce' }],
    },
  ],
});
