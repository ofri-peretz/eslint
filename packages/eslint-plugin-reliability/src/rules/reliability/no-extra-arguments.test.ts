/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noExtraArguments } from './no-extra-arguments';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-extra-arguments', noExtraArguments, {
  valid: [
    {
      name: 'declare function has no body',
      code: 'declare function f(a: number): void; f(1, 2);',
    },
    { name: 'exact', code: 'function f(a) {} f(1);' },
    { name: 'fewer', code: 'function f(a, b) {} f(1);' },
    { name: 'rest', code: 'function f(a, ...r) {} f(1, 2, 3);' },
    {
      name: 'arguments',
      code: 'function f() { return arguments.length; } f(1, 2);',
    },
    { name: 'spread call', code: 'function f(a) {} f(...xs);' },
    { name: 'unknown function', code: 'g(1, 2);' },
    { name: 'member call', code: 'function f(a) {} o.f(1, 2);' },
    { name: 'reassigned function', code: 'function f(a) {} f = g; f(1, 2);' },
    { name: 'let binding', code: 'let f = (a) => a; f(1, 2);' },
    { name: 'imported', code: 'import f from "x"; f(1, 2);' },
    { name: 'const non-function', code: 'const f = make(); f(1, 2);' },
    { name: 'destructured const', code: 'const { f } = o; f(1, 2);' },
    { name: 'optional call', code: 'function f(a) {} f?.(1, 2);' },
    {
      name: 'arrow inside reads outer arguments',
      code: 'function f() { return () => arguments; } f(1);',
    },
    { name: 'parameter', code: 'function h(f) { f(1, 2); }' },
    {
      name: 'empty arrow stub',
      code: "const DEBUG = () => {}; DEBUG('a', 1);",
    },
    { name: 'empty declaration stub', code: 'function noop() {} noop(1);' },
    {
      name: 'empty function expression stub, comment only',
      code: 'const noop = function () { /* off */ }; noop(1);',
    },
  ],
  invalid: [
    {
      name: 'empty body with a parameter is not a stub',
      code: 'const f = (a) => {}; f(1, 2);',
      errors: [{ messageId: 'extraArguments' }],
    },
    {
      name: 'arrow returning an empty object is not empty',
      code: 'const f = () => ({}); f(1);',
      errors: [{ messageId: 'extraArguments' }],
    },
    {
      name: 'declaration',
      code: 'function f(a) {} f(1, 2);',
      errors: [{ messageId: 'extraArguments' }],
    },
    {
      name: 'const arrow',
      code: 'const f = (a) => a; f(1, 2, 3);',
      errors: [{ messageId: 'extraArguments' }],
    },
    {
      name: 'const function expression, no params',
      code: 'const f = function () { return 1; }; f(1);',
      errors: [{ messageId: 'extraArguments' }],
    },
    {
      name: 'typed',
      code: 'const f = ((a: number) => a) as (a: number) => number; f(1, 2);',
      errors: [{ messageId: 'extraArguments' }],
    },
    {
      name: 'arrow does not own arguments',
      code: 'const f = () => 1; f(2);',
      errors: [{ messageId: 'extraArguments' }],
    },
    {
      name: 'nested function reads its own arguments only',
      code: 'function f(a) { function g() { return arguments; } } f(1, 2);',
      errors: [{ messageId: 'extraArguments' }],
    },
  ],
});
