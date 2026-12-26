/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noArrayCallbackExtraParams } from './no-array-callback-extra-params';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

const err = [{ messageId: 'extraParameter' as const }];

ruleTester.run('no-array-callback-extra-params', noArrayCallbackExtraParams, {
  valid: [
    {
      name: 'a member callback is not resolved to a function',
      code: 'const xs = [1]; xs.map(handlers.run);',
    },
    {
      name: 'a spread of callbacks is not one callback',
      code: 'const xs = [1]; xs.map(...fns);',
    },
    {
      name: 'a computed method name is not a method',
      code: 'const xs = [1]; xs[m](parseInt);',
    },
    {
      name: 'an undeclared callback name',
      code: 'const xs = [1]; xs.map(undeclaredFn);',
    },
    {
      name: 'an any-annotated default is not a non-number',
      code: "function f(a, b: any = 'x') { return a; } [1].map(f);",
    },
    { name: 'a spread of callbacks', code: '[1].map(...fns);' },
    { name: 'a spread mapper', code: 'Array.from(xs, ...fns);' },
    { name: 'an inline arrow', code: "['1', '2'].map((s) => parseInt(s));" },
    {
      name: 'parseInt with its radix spelled out',
      code: "['1'].map((s) => parseInt(s, 10));",
    },
    { name: 'a builtin with one parameter', code: "['1', '2'].map(Number);" },
    { name: 'String as a callback', code: '[1, 2].map(String);' },
    {
      name: 'a receiver of unknown type: an observable takes a different callback',
      code: 'stream.map(parseInt);',
    },
    {
      name: 'a shadowed parseInt is the local function',
      code: 'const parseInt = (s) => s; ["1"].map(parseInt);',
    },
    {
      name: 'a shadowed Number is not the global',
      code: 'const Number = { parseInt: (s) => s }; ["1"].map(Number.parseInt);',
    },
    {
      name: 'Number.other is not parseInt',
      code: '["1"].map(Number.isInteger);',
    },
    {
      name: 'an object other than Number',
      code: '["1"].map(Other.parseInt);',
    },
    {
      name: 'a function with one parameter',
      code: 'function f(x) { return x; } [1].map(f);',
    },
    {
      name: 'a function whose second parameter is required',
      code: 'function f(x, i) { return x + i; } [1].map(f);',
    },
    {
      name: 'a numeric default is a deliberate index',
      code: 'function f(x, i = 0) { return x + i; } [1].map(f);',
    },
    {
      name: 'a number annotation with a default',
      code: 'function f(x, i: number = 0) { return x + i; } [1].map(f);',
    },
    {
      name: 'an optional number annotation',
      code: 'function f(x, i?: number) { return x + i; } [1].map(f);',
    },
    {
      name: 'an optional second parameter with no annotation says nothing',
      code: 'function f(x, i?) { return x; } [1].map(f);',
    },
    {
      name: 'a default that is an identifier says nothing',
      code: 'function f(x, i = start) { return x; } [1].map(f);',
    },
    {
      name: 'a rest second parameter',
      code: 'function f(x, ...rest) { return x; } [1].map(f);',
    },
    {
      name: 'a destructured second parameter',
      code: 'function f(x, { a }) { return x; } [1].map(f);',
    },
    {
      name: 'an imported function is not read',
      code: "import { f } from 'm'; [1].map(f);",
    },
    {
      name: 'a member callback is not resolved without types',
      code: '[1].map(this.handle);',
    },
    {
      name: 'a declared-only function has no body to read',
      code: 'declare function f(x: number, s?: string): void; [1].map(f);',
    },
    {
      name: 'a callback in the wrong position',
      code: '[1].map(undefined, parseInt);',
    },
    {
      name: 'no arguments',
      code: '[1].map();',
    },
    {
      name: 'a method that does not pass the index to a mapper',
      code: '["1"].reduce(parseInt, 0);',
    },
    {
      name: 'an optional call',
      code: '["1"].map?.(parseInt);',
    },
    {
      name: 'an optional member',
      code: '["1"]?.map(parseInt);',
    },
    {
      name: 'a dynamic method',
      code: '["1"][m](parseInt);',
    },
    {
      name: 'Array.from with no mapper',
      code: 'Array.from(xs);',
    },
    {
      name: 'Array.from with a safe mapper',
      code: 'Array.from(xs, Number);',
    },
    {
      name: 'a shadowed Array',
      code: 'const Array = make(); Array.from(xs, parseInt);',
    },
    {
      name: 'a function whose second parameter is a string but required',
      code: 'function f(x, s: string) { return x; } [1].map(f);',
    },
  ],
  invalid: [
    {
      name: 'a destructured second parameter with an object default is no index',
      code: 'const xs = [1]; xs.map((a, { b } = {}) => a);',
      errors: err,
    },
    {
      name: 'the classic: parseInt reads the index as its radix',
      code: "['1', '2', '3'].map(parseInt);",
      errors: err,
    },
    {
      name: 'Number.parseInt',
      code: "['1', '2'].map(Number.parseInt);",
      errors: err,
    },
    {
      name: 'a const array annotated as an array',
      code: 'function g(xs: string[]) { return xs.map(parseInt); }',
      errors: err,
    },
    {
      name: 'filter',
      code: "['1'].filter(parseInt);",
      errors: err,
    },
    {
      name: 'Array.from passes the index as the second argument',
      code: 'Array.from(xs, parseInt);',
      errors: err,
    },
    {
      name: 'a function with an options default',
      code: 'function f(x, opts = {}) { return opts; } [1].map(f);',
      errors: err,
    },
    {
      name: 'a string default',
      code: "function f(x, label = 'a') { return label; } [1].forEach(f);",
      errors: err,
    },
    {
      name: 'a boolean default',
      code: 'function f(x, flag = true) { return flag; } [1].some(f);',
      errors: err,
    },
    {
      name: 'a null default',
      code: 'function f(x, o = null) { return o; } [1].every(f);',
      errors: err,
    },
    {
      name: 'an array default',
      code: 'function f(x, o = []) { return o; } [1].find(f);',
      errors: err,
    },
    {
      name: 'a template default',
      code: 'function f(x, o = `a`) { return o; } [1].findIndex(f);',
      errors: err,
    },
    {
      name: 'an arrow default',
      code: 'function f(x, o = () => 1) { return o; } [1].findLast(f);',
      errors: err,
    },
    {
      name: 'a function expression default',
      code: 'function f(x, o = function () {}) { return o; } [1].findLastIndex(f);',
      errors: err,
    },
    {
      name: 'a destructured options default',
      code: 'function f(x, { a } = {}) { return a; } [1].flatMap(f);',
      errors: err,
    },
    {
      name: 'a string annotation with a default',
      code: "function f(x, s: string = '') { return s; } [1].map(f);",
      errors: err,
    },
    {
      name: 'an optional string annotation',
      code: 'function f(x, s?: string) { return s; } [1].map(f);',
      errors: err,
    },
    {
      name: 'an optional boolean annotation',
      code: 'function f(x, s?: boolean) { return s; } [1].map(f);',
      errors: err,
    },
    {
      name: 'an optional object annotation',
      code: 'function f(x, s?: { a: 1 }) { return s; } [1].map(f);',
      errors: err,
    },
    {
      name: 'an optional array annotation',
      code: 'function f(x, s?: string[]) { return s; } [1].map(f);',
      errors: err,
    },
    {
      name: 'an optional function annotation',
      code: 'function f(x, s?: () => void) { return s; } [1].map(f);',
      errors: err,
    },
    {
      name: 'a const arrow function',
      code: "const f = (x, label = 'a') => label; [1].map(f);",
      errors: err,
    },
    {
      name: 'a const function expression',
      code: "const f = function (x, label = 'a') { return label; }; [1].map(f);",
      errors: err,
    },
    {
      name: 'a type assertion around the callback',
      code: "function f(x, label = 'a') { return label; } [1].map(f as F);",
      errors: err,
    },
  ],
});
