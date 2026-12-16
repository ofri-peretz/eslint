import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noGlobalThis } from '../rules/no-global-this';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('no-global-this', noGlobalThis, {
  valid: [
    { name: 'method', code: 'class A { m() { return this.foo; } }' },
    { name: 'function', code: 'function f() { return this.x; }' },
    {
      name: 'function expression',
      code: 'const f = function () { return this.x; };',
    },
    { name: 'field initialiser', code: 'class A { a = this.b; b = 1; }' },
    { name: 'static block', code: 'class A { static { this.x = 1; } }' },
    { name: 'object method', code: 'const o = { m() { return this.x; } };' },
    {
      name: 'arrow inside a method',
      code: 'class A { m() { return () => this.x; } }',
    },
    { name: 'globalThis', code: 'globalThis.foo = 1;' },
  ],
  invalid: [
    {
      name: 'assignment',
      code: 'this.foo = 1;',
      errors: [{ messageId: 'noGlobalThis' }],
    },
    {
      name: 'call',
      code: 'this.bar();',
      errors: [{ messageId: 'noGlobalThis' }],
    },
    {
      name: 'arrow at top level inherits it',
      code: 'const f = () => this.x;',
      errors: [{ messageId: 'noGlobalThis' }],
    },
    {
      name: 'inside a block',
      code: 'if (a) { this.x = 1; }',
      errors: [{ messageId: 'noGlobalThis' }],
    },
    {
      name: 'a computed class key is evaluated outside',
      code: 'class A { [this.k]() {} }',
      errors: [{ messageId: 'noGlobalThis' }],
    },
  ],
});
