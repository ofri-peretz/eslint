import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { publicStaticReadonly } from './public-static-readonly';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('public-static-readonly', publicStaticReadonly, {
  valid: [
    { name: 'accepts: readonly', code: 'class A { static readonly x = 1; }' },
    {
      name: 'accepts: private and protected',
      code: 'class A { private static x = 1; protected static y = 2; static #z = 3; }',
    },
    { name: 'accepts: an instance field', code: 'class A { x = 1; }' },
    {
      name: 'accepts: an ambient declaration',
      code: 'class A { declare static x: number; }',
    },
  ],
  invalid: [
    {
      name: 'reports: a public static field',
      code: 'class A { static x = 1; }',
      errors: [{ messageId: 'readonly' }],
    },
    {
      name: 'reports: an explicit public one',
      code: 'class A { public static x = 1; }',
      errors: [{ messageId: 'readonly' }],
    },
    {
      name: 'reports: a computed string key',
      code: "class A { static ['x'] = 1; }",
      errors: [{ messageId: 'readonly' }],
    },
    {
      name: 'reports: a computed dynamic key',
      code: 'class A { static [k] = 1; }',
      errors: [{ messageId: 'readonly' }],
    },
  ],
});
