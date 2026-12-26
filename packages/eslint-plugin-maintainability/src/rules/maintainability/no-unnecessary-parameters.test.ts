/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import * as espree from 'espree';
import { noUnnecessaryParameters } from '../../rules/maintainability/no-unnecessary-parameters';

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

const same = (name: string, fn: string, value: string, count = 2) => ({
  messageId: 'sameValue' as const,
  data: { name, fn, value, count: String(count) },
});
const never = (name: string, fn: string, count = 2) => ({
  messageId: 'neverPassed' as const,
  data: { name, fn, value: '', count: String(count) },
});

ruleTester.run('no-unnecessary-parameters', noUnnecessaryParameters, {
  valid: [
    {
      name: 'different values at the calls',
      code: 'function f(a) { return a; } f(1); f(2);',
    },
    {
      name: 'a value that is not static at one call',
      code: 'function f(a) { return a; } f(1); f(x);',
    },
    {
      name: 'a value that is not static at any call',
      code: 'function f(a) { return a; } f(x); f(x);',
    },
    {
      name: 'a regular expression literal',
      code: 'function f(a) { return a; } f(/x/); f(/x/);',
    },
    {
      name: 'an object literal',
      code: 'function f(a) { return a; } f({}); f({});',
    },
    {
      name: 'a negative number is not a literal',
      code: 'function f(a) { return a; } f(-1); f(-1);',
    },
    {
      name: 'a template with an expression',
      code: 'function f(a) { return a; } f(`${x}`); f(`${x}`);',
    },
    {
      name: 'the same text with a different type',
      code: "function f(a) { return a; } f(1); f('1');",
    },
    {
      name: 'a value passed once and omitted once',
      code: 'function f(a) { return a; } f(1); f();',
    },
    {
      name: 'a shadowed undefined',
      code: 'const undefined = 1; function f(a) { return a; } f(undefined); f(undefined);',
    },
    {
      name: 'one call is below the minimum',
      code: 'function f(a) { return a; } f(1);',
    },
    { name: 'no calls', code: 'function f(a) { return a; }' },
    {
      name: 'two calls are below a minimum of three',
      code: 'function f(a) { return a; } f(1); f(1);',
      options: [{ minimumCallCount: 3 }],
    },
    {
      name: 'an exported function',
      code: 'export function f(a) { return a; } f(1); f(1);',
    },
    {
      name: 'an exported const',
      code: 'export const f = (a) => a; f(1); f(1);',
    },
    {
      name: 'a default exported function',
      code: 'export default function f(a) { return a; } f(1); f(1);',
    },
    {
      name: 'an anonymous default export',
      code: 'export default function (a) { return a; }',
    },
    {
      name: 'a function exported by name',
      code: 'function f(a) { return a; } f(1); f(1); export { f };',
    },
    {
      name: 'a function passed as a callback',
      code: 'function f(a) { return a; } f(1); f(1); list.map(f);',
    },
    {
      name: 'a function called with an optional call',
      code: 'function f(a) { return a; } f(1); f?.(1);',
    },
    {
      name: 'a function called with call()',
      code: 'function f(a) { return a; } f(1); f.call(null, 1);',
    },
    {
      name: 'a function used as a constructor',
      code: 'function F(a) { this.a = a; } new F(1); new F(1);',
    },
    {
      name: 'a function behind a type assertion',
      code: 'function f(a) { return a; } f(1); (f as any)(1);',
    },
    {
      name: 'a function used as an argument of its own name',
      code: 'function f(a) { return a; } f(1); g(f);',
    },
    {
      name: 'a recursive function',
      code: 'function f(a, n) { return n ? f(a, n - 1) : a; } f(1, 2); f(1, 3);',
    },
    {
      name: 'a function that reads arguments',
      code: 'function f(a) { return arguments[0]; } f(1); f(1);',
    },
    {
      name: 'a type predicate',
      code: 'function f(a: unknown, b: number): a is string { return b > 0; } f(x, 1); f(y, 1);',
    },
    {
      name: 'a function with a this parameter',
      code: 'function f(this: Foo, a) { return a; } f(1); f(1);',
    },
    {
      name: 'a file that calls eval',
      code: 'function f(a) { return a; } f(1); f(1); eval(code);',
    },
    {
      name: 'a spread before the parameter',
      code: 'function f(a, b) { return b; } f(...xs, 1); f(...ys, 1);',
    },
    {
      name: 'a spread at the parameter',
      code: 'function f(a) { return a; } f(...xs); f(...xs);',
    },
    {
      name: 'a parameter with a default',
      code: 'function f(a = 1) { return a; } f(1); f(1);',
    },
    {
      name: 'a rest parameter',
      code: 'function f(...a) { return a; } f(1); f(1);',
    },
    {
      name: 'a destructured parameter',
      code: 'function f({ a }) { return a; } f({ a: 1 }); f({ a: 1 });',
    },
    {
      name: 'a let binding of an arrow function',
      code: 'let f = (a) => a; f(1); f(1);',
    },
    {
      name: 'a destructured declaration',
      code: 'const { f } = o; f(1); f(1);',
    },
    {
      name: 'a const that is not a function',
      code: 'const f = make(); f(1); f(1);',
    },
    { name: 'a loop variable', code: 'for (const f of fns) { f(1); f(1); }' },
    {
      name: 'a declared const with no value',
      code: 'declare const f: (a: number) => void; f(1); f(1);',
    },
    {
      name: 'a function declared twice',
      code: 'var f = 1; function f(a) { return a; } f(1); f(1);',
    },
    {
      name: 'a reassigned function',
      code: 'function f(a) { return a; } f = g; f(1); f(1);',
    },
    {
      name: 'a function referenced in a type query',
      code: 'function f(a) { return a; } f(1); f(1); type T = typeof f;',
    },
    {
      name: 'a call of a member with the same name',
      code: 'function f(a) { return a; } o.f(1); o.f(1);',
    },
    {
      name: 'a shadowing parameter of the same name',
      code: 'function f(a) { return a; } function g(f) { f(1); f(1); } g(h);',
    },
  ],
  invalid: [
    {
      name: 'a number passed at every call',
      code: 'function f(a) { return a; } f(1); f(1);',
      errors: [same('a', 'f', '1')],
    },
    {
      name: 'a string passed at every call',
      code: "function f(a) { return a; } f('x'); f('x');",
      errors: [same('a', 'f', "'x'")],
    },
    {
      name: 'a string in a different quote style is the same value',
      code: 'function f(a) { return a; } f(\'x\'); f("x");',
      errors: [same('a', 'f', "'x'")],
    },
    {
      name: 'a static template is the same value as a string',
      code: "function f(a) { return a; } f(`x`); f('x');",
      errors: [same('a', 'f', '`x`')],
    },
    {
      name: 'null passed at every call',
      code: 'function f(a) { return a; } f(null); f(null);',
      errors: [same('a', 'f', 'null')],
    },
    {
      name: 'true passed at every call',
      code: 'function f(a) { return a; } f(true); f(true);',
      errors: [same('a', 'f', 'true')],
    },
    {
      name: 'a bigint passed at every call',
      code: 'function f(a) { return a; } f(1n); f(1n);',
      errors: [same('a', 'f', '1n')],
    },
    {
      name: 'a parameter that is never passed',
      code: 'function f(a, b) { return a; } f(1); f(2);',
      errors: [never('b', 'f')],
    },
    {
      name: 'a parameter that is passed as undefined',
      code: 'function f(a) { return a; } f(undefined); f();',
      errors: [
        {
          ...never('a', 'f'),
          data: { name: 'a', fn: 'f', value: 'undefined', count: '2' },
        },
      ],
    },
    {
      name: 'a parameter that is passed as undefined every time',
      code: 'function f(a) { return a; } f(undefined); f(undefined);',
      errors: [
        {
          ...never('a', 'f'),
          data: { name: 'a', fn: 'f', value: 'undefined', count: '2' },
        },
      ],
    },
    {
      name: 'one parameter of several is constant',
      code: 'function f(a, b, c) { return a + b + c; } f(x, 1, y); f(z, 1, w);',
      errors: [same('b', 'f', '1')],
    },
    {
      name: 'several parameters are constant',
      code: "function f(a, b) { return a + b; } f(1, 'x'); f(1, 'x');",
      errors: [same('a', 'f', '1'), same('b', 'f', "'x'")],
    },
    {
      name: 'three calls',
      code: 'function f(a) { return a; } f(1); f(1); f(1);',
      errors: [same('a', 'f', '1', 3)],
    },
    {
      name: 'a function called before its declaration',
      code: 'f(1); function f(a) { return a; } f(1);',
      errors: [same('a', 'f', '1')],
    },
    {
      name: 'calls from nested functions',
      code: 'function f(a) { return a; } function g() { f(1); } function h() { f(1); }',
      errors: [same('a', 'f', '1')],
    },
    {
      name: 'an arrow function bound to a const',
      code: 'const f = (a) => a; f(1); f(1);',
      errors: [same('a', 'f', '1')],
    },
    {
      name: 'a function expression bound to a const',
      code: 'const f = function (a) { return a; }; f(1); f(1);',
      errors: [same('a', 'f', '1')],
    },
    {
      name: 'a named function expression bound to a const',
      code: 'const f = function g(a) { return a; }; f(1); f(1);',
      errors: [same('a', 'f', '1')],
    },
    {
      name: 'a typed parameter',
      code: 'function f(a: number): number { return a; } f(1); f(1);',
      errors: [same('a', 'f', '1')],
    },
    {
      name: 'a function with a non-predicate return type that uses its own scope',
      code: 'function f(a: number): boolean { return a > 0; } f(1); f(1);',
      errors: [same('a', 'f', '1')],
    },
    {
      name: 'a function that does not read arguments, nested in one that does',
      code: 'function outer() { return arguments; } function f(a) { return a; } f(1); f(1);',
      errors: [same('a', 'f', '1')],
    },
    {
      name: 'a minimum of one call',
      code: 'function f(a) { return a; } f(1);',
      options: [{ minimumCallCount: 1 }],
      errors: [same('a', 'f', '1', 1)],
    },
    {
      name: 'an empty options object uses the default minimum',
      code: 'function f(a) { return a; } f(1); f(1);',
      options: [{}],
      errors: [same('a', 'f', '1')],
    },
    {
      name: 'a comment in the call',
      code: 'function f(a) { return a; } f(/* always */ 1); f(1);',
      errors: [same('a', 'f', '1')],
    },
    {
      name: 'a nested function, not global',
      code: 'function outer() { function f(a) { return a; } f(1); f(1); }',
      errors: [same('a', 'f', '1')],
    },
    {
      name: 'a function in a commonjs-style script is not global',
      code: 'function f(a) { return a; } f(1); f(1);',
      languageOptions: { sourceType: 'commonjs' as const },
      errors: [same('a', 'f', '1')],
    },
    {
      name: 'the report points at the parameter',
      code: 'function f(a) { return a; } f(1); f(1);',
      errors: [
        { messageId: 'sameValue' as const, line: 1, column: 12, endColumn: 13 },
      ],
    },
  ],
});

// RuleTester pins sourceType to module for TypeScript files; a script needs espree.
const scriptTester = new RuleTester({
  languageOptions: { parser: espree, ecmaVersion: 2022, sourceType: 'script' },
});

scriptTester.run(
  'no-unnecessary-parameters (script)',
  noUnnecessaryParameters,
  {
    valid: [
      {
        name: 'a top-level function of a script is global',
        code: 'function f(a) { return a; } f(1); f(1);',
        filename: 'a.js',
      },
    ],
    invalid: [],
  },
);
