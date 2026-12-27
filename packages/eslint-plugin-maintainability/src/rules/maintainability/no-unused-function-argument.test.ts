/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnusedFunctionArgument } from './no-unused-function-argument';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const unused = (name: string) => ({
  messageId: 'unusedArgument' as const,
  data: { name },
});

ruleTester.run('no-unused-function-argument', noUnusedFunctionArgument, {
  valid: [
    {
      name: 'allows a parameter used as an object shorthand',
      code: 'function f(a) { return { a }; }',
    },
    {
      name: 'allows unread parameters when the body reads arguments',
      code: 'function f(a, b) { a = 1; g.call(arguments); }',
    },
    {
      name: 'allows an unread parameter prefixed with an underscore',
      code: 'function f(_a) {}',
    },
    {
      name: 'allows a TypeScript this parameter',
      code: 'function f(this: Window) {}',
    },
    {
      name: 'allows an unread parameter on a class setter',
      code: 'class C { set value(v) {} }',
    },
    {
      name: 'allows an unread parameter on an object setter',
      code: 'const o = { set p(v) {} };',
    },
    {
      name: 'allows a readonly constructor parameter property',
      code: 'class C { constructor(readonly a: number) {} }',
    },
    {
      name: 'allows a public constructor parameter property with a default',
      code: 'class C { constructor(public a: number = 1) {} }',
    },
    {
      name: 'allows an arrow parameter returned by its body',
      code: 'const f = (a) => a;',
    },
    {
      name: 'allows a parameter read by a nested function',
      code: 'function f(a) { function g() { return a; } return g; }',
    },
    {
      name: 'allows parameter names in a function type',
      code: 'type F = (a: string) => void;',
    },
  ],
  invalid: [
    {
      name: 'reports a sole unread parameter',
      code: 'function f(a) {}',
      errors: [unused('a')],
    },
    {
      name: 'reports an unread parameter that precedes a used one',
      code: 'function f(a, b) { return b; }',
      errors: [unused('a')],
    },
    {
      name: 'reports an unread parameter with a default',
      code: 'function f(a = 1) {}',
      errors: [unused('a')],
    },
    {
      name: 'reports a parameter that is only written to',
      code: 'function f(a) { a = 1; }',
      errors: [unused('a')],
    },
    {
      name: 'reports an unread destructured property',
      code: 'const f = ({ a, b }) => b;',
      errors: [unused('a')],
    },
    {
      name: 'reports an unread rest parameter',
      code: 'const f = function f(...rest) {};',
      errors: [unused('rest')],
    },
    {
      name: 'reports an unread parameter beside a lookalike arguments_ variable',
      code: 'function f(a) { const arguments_ = 1; return arguments_; }',
      errors: [unused('a')],
    },
  ],
});
