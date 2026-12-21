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
    {
      name: 'a function with a this parameter',
      code: 'function f(this: Window) { return this.x; }',
    },
    {
      name: 'arrow inside a plain function',
      code: 'function f() { return () => this.x; }',
    },
    {
      name: 'object method with an arrow inside',
      code: 'const o = { m() { return [1].map(() => this.x); } };',
    },
    {
      name: 'inside a namespace',
      code: 'namespace N { export function g() { return this.x; } }',
    },
    {
      name: 'directly in a namespace block',
      code: 'namespace N { this.x = 1; }',
    },
    {
      name: 'the value of a computed field is not its key',
      code: 'class A { [k] = this.x; }',
    },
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
      name: 'property read (sonarjs/no-global-this shape)',
      code: 'const v = this.value;',
      errors: [{ messageId: 'noGlobalThis' }],
    },
    {
      name: 'passed as an argument',
      code: 'register(this);',
      errors: [{ messageId: 'noGlobalThis' }],
    },
    {
      name: 'nested arrows at top level',
      code: 'const f = () => () => this.x;',
      errors: [{ messageId: 'noGlobalThis' }],
    },
    {
      name: 'two uses are two reports',
      code: 'this.a = this.b;',
      errors: [{ messageId: 'noGlobalThis' }, { messageId: 'noGlobalThis' }],
    },
    {
      name: 'inside a top-level template literal',
      code: 'const s = `${this.x}`;',
      errors: [{ messageId: 'noGlobalThis' }],
    },
    {
      name: 'a computed class key is evaluated outside',
      code: 'class A { [this.k]() {} }',
      errors: [{ messageId: 'noGlobalThis' }],
    },
    {
      name: 'a computed key that is exactly this',
      code: 'class A { [this]() {} }',
      errors: [{ messageId: 'noGlobalThis' }],
    },
  ],
});
