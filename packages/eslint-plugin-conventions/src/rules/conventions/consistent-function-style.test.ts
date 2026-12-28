import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { consistentFunctionStyle } from './consistent-function-style';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('consistent-function-style', consistentFunctionStyle, {
  valid: [
    {
      name: 'accepts: declaration by default',
      code: 'function f() {}',
    },
    {
      name: 'accepts: named export ignored by default',
      code: 'export const f = () => 1;',
    },
    {
      name: 'accepts: default export ignored by default',
      code: 'export default () => 1;',
    },
    {
      name: 'accepts: callback ignored by default',
      code: 'a.map((x) => x);',
    },
    {
      name: 'accepts: property ignored by default',
      code: 'const o = { f: () => 1 };',
    },
    {
      name: 'accepts: arrow using this',
      code: 'const f = () => this.a;',
    },
    {
      name: 'accepts: arrow using arguments',
      code: 'const f = () => arguments;',
    },
    {
      name: 'accepts: arrow using super',
      code: 'class B extends A { m() { const f = () => super.m(); } }',
    },
    {
      name: 'accepts: arrow using new.target',
      code: 'function F() { const f = () => new.target; }',
    },
    {
      name: 'accepts: typed variable',
      code: 'const f: Handler = () => 1;',
    },
    {
      name: 'accepts: reassigned variable',
      code: 'let f = () => 1;\nf = () => 2;',
    },
    {
      name: 'accepts: assertion signature',
      code: 'const f = (x: unknown): asserts x => { if (!x) throw x; };',
    },
    {
      name: 'accepts: IIFE',
      code: '(function () {})();',
      options: [{ callbacks: 'arrow-function' }],
    },
    {
      name: 'accepts: accessors',
      code: 'const o = { get a() { return 1; }, set a(v) {} };',
      options: [{ objectProperties: 'arrow-function' }],
    },
    {
      name: 'accepts: class members',
      code: 'class A { m() {} p = () => 1; }',
    },
    {
      name: 'accepts: destructuring default',
      code: 'const { a = () => 1 } = o;',
    },
    {
      name: 'accepts: assignment has no role',
      code: 'a = () => 1;',
    },
    {
      name: 'accepts: function using this',
      code: 'function f() { return this; }',
      options: [{ namedFunctions: 'arrow-function' }],
    },
    {
      name: 'accepts: generator',
      code: 'function* f() {}',
      options: [{ namedFunctions: 'arrow-function' }],
    },
    {
      name: 'accepts: overload implementation',
      code: 'function f(a: string): void;\nfunction f(a: unknown) {}',
      options: [{ namedFunctions: 'arrow-function' }],
    },
    {
      name: 'accepts: exported overload',
      code: 'export function f(a: string): void;\nexport function f(a: unknown) {}',
      options: [{ namedExports: 'arrow-function' }],
    },
  ],
  invalid: [
    {
      name: 'reports: arrow constant',
      code: 'const f = () => 1;',
      errors: [{ messageId: 'style' }],
    },
    {
      name: 'reports: function expression constant',
      code: 'const f = function () {};',
      errors: [{ messageId: 'style' }],
    },
    {
      name: 'reports: declaration when arrow is required',
      code: 'function f() {}',
      options: [{ namedFunctions: 'arrow-function' }],
      errors: [{ messageId: 'style' }],
    },
    {
      name: 'reports: declaration in a block',
      code: '{ function f() {} }',
      options: [{ namedFunctions: 'arrow-function' }],
      errors: [{ messageId: 'style' }],
    },
    {
      name: 'reports: declaration after another statement',
      code: 'a();\nfunction f() {}',
      options: [{ namedFunctions: 'arrow-function' }],
      errors: [{ messageId: 'style' }],
    },
    {
      name: 'reports: named export',
      code: 'export const f = () => 1;',
      options: [{ namedExports: 'declaration' }],
      errors: [{ messageId: 'style' }],
    },
    {
      name: 'reports: exported declaration',
      code: 'export function f() {}',
      options: [{ namedExports: 'arrow-function' }],
      errors: [{ messageId: 'style' }],
    },
    {
      name: 'reports: default export',
      code: 'export default () => 1;',
      options: [{ defaultExport: 'declaration' }],
      errors: [{ messageId: 'style' }],
    },
    {
      name: 'reports: default declaration',
      code: 'export default function f() {}',
      options: [{ defaultExport: 'arrow-function' }],
      errors: [{ messageId: 'style' }],
    },
    {
      name: 'reports: callback',
      code: 'a.map(function (x) { return x; });',
      options: [{ callbacks: 'arrow-function' }],
      errors: [{ messageId: 'style' }],
    },
    {
      name: 'reports: constructor callback',
      code: 'new P((r) => r());',
      options: [{ callbacks: 'function-expression' }],
      errors: [{ messageId: 'style' }],
    },
    {
      name: 'reports: method property',
      code: 'const o = { f() {} };',
      options: [{ objectProperties: 'arrow-function' }],
      errors: [{ messageId: 'style' }],
    },
    {
      name: 'reports: computed property value',
      code: "const o = { ['f']: () => 1 };",
      options: [{ objectProperties: 'method' }],
      errors: [{ messageId: 'style' }],
    },
    {
      name: 'reports: declaration in a switch case',
      code: 'switch (a) { case 1: function f() {} }',
      options: [{ namedFunctions: 'arrow-function' }],
      errors: [{ messageId: 'style' }],
    },
  ],
});
