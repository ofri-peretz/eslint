import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noStaticOnlyClass } from './no-static-only-class';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('no-static-only-class', noStaticOnlyClass, {
  valid: [
    {
      name: 'accepts: empty',
      code: 'class A {}',
    },
    {
      name: 'accepts: instance member',
      code: 'class A { static a() {} b() {} }',
    },
    {
      name: 'accepts: extends',
      code: 'class A extends B { static a() {} }',
    },
    {
      name: 'accepts: private',
      code: 'class A { static #a = 1; }',
    },
    {
      name: 'accepts: private modifier',
      code: 'class A { private static a = 1; }',
    },
    {
      name: 'accepts: readonly',
      code: 'class A { static readonly a = 1; }',
    },
    {
      name: 'accepts: static block',
      code: 'class A { static {} }',
    },
    {
      name: 'accepts: decorated',
      code: '@d class A { static a() {} }',
    },
  ],
  invalid: [
    {
      name: 'reports: exported class',
      code: 'export class A { static a = 1; }',
      errors: [{ messageId: 'staticOnly' }],
    },
    {
      name: 'reports: methods',
      code: 'class A { static a() {} static b = 1; }',
      errors: [{ messageId: 'staticOnly' }],
    },
    {
      name: 'reports: expression',
      code: 'const A = class { static a() {} };',
      errors: [{ messageId: 'staticOnly' }],
    },
  ],
});
