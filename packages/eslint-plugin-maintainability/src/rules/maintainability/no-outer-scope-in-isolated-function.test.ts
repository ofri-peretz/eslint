/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noOuterScopeInIsolatedFunction } from '../../rules/maintainability/no-outer-scope-in-isolated-function';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run(
  'no-outer-scope-in-isolated-function',
  noOuterScopeInIsolatedFunction,
  {
    valid: [
      {
        name: 'unrelated comment',
        code: 'const o = 1;\n// not a marker\nconst f = () => o;',
      },
      {
        name: 'callee is a call result',
        code: 'const o = 1; getFn()(() => o);',
      },
      {
        name: 'an ordinary function using outer scope',
        code: 'const x = 1; function f() { return x; }',
      },
      {
        name: 'isolated, only locals and globals',
        code: '/** @isolated */ function f(a) { const b = Math.max(a, 1); return b; }',
      },
      {
        name: 'passed to makeSynchronous, uses a global',
        code: 'makeSynchronous(async () => fetch("u"));',
      },
      {
        name: 'a type reference is erased',
        code: 'type T = number; /** @isolated */ function f(a: T) { return a; }',
      },
      {
        name: 'custom function list ignores the default',
        code: 'const x = 1; makeSynchronous(() => x);',
        options: [{ functions: ['other'] }],
      },
    ],
    invalid: [
      {
        name: 'comment marker',
        code: 'const x = 1; /** @isolated */ function f() { return x; }',
        errors: [
          {
            messageId: 'outerScope',
            data: { name: 'x', reason: 'marked @isolated' },
          },
        ],
      },
      {
        name: 'marker on a variable declaration',
        code: 'const x = 1; // @isolated\nconst f = () => x;',
        errors: [{ messageId: 'outerScope' }],
      },
      {
        name: 'marker on an exported declaration',
        code: 'const x = 1; /* @isolated - runs in a worker */\nexport const f = () => x;',
        errors: [{ messageId: 'outerScope' }],
      },
      {
        name: 'passed to makeSynchronous',
        code: 'const x = 1; makeSynchronous(async () => x);',
        errors: [
          {
            messageId: 'outerScope',
            data: { name: 'x', reason: 'passed to `makeSynchronous()`' },
          },
        ],
      },
      {
        name: 'member call of a configured name',
        code: 'const x = 1; lib.workerize(function () { return x; });',
        errors: [{ messageId: 'outerScope' }],
      },
      {
        name: 'a nested function is part of the isolated one',
        code: 'const x = 1; /** @isolated */ function f() { return () => x; }',
        errors: [{ messageId: 'outerScope' }],
      },
      {
        name: 'a parameter of the enclosing function',
        code: 'function g(p) { /** @isolated */ const f = () => p; }',
        errors: [{ messageId: 'outerScope' }],
      },
      {
        name: 'custom comment',
        code: 'const x = 1; /** @worker */ function f() { return x; }',
        options: [{ comments: ['@worker'] }],
        errors: [{ messageId: 'outerScope' }],
      },
    ],
  },
);
