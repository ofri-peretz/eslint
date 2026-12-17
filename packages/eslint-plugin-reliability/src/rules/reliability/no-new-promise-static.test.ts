/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noNewPromiseStatic } from './no-new-promise-static';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-new-promise-static', noNewPromiseStatic, {
  valid: [
    {
      name: 'allows Promise.resolve() called as a static',
      code: 'Promise.resolve()',
    },
    {
      name: 'allows Promise.reject() called as a static',
      code: 'Promise.reject()',
    },
    { name: 'allows Promise.all() called as a static', code: 'Promise.all()' },
    {
      name: 'allows Promise.race() called as a static',
      code: 'Promise.race()',
    },
    {
      name: 'allows Promise.withResolvers() called as a static',
      code: 'Promise.withResolvers()',
    },
    {
      name: 'allows constructing a Promise with an executor',
      code: 'new Promise(function (resolve, reject) {})',
    },
    { name: 'allows constructing an unrelated class', code: 'new SomeClass()' },
    {
      name: 'allows resolve() called on an unrelated class',
      code: 'SomeClass.resolve()',
    },
    {
      name: 'allows new on a static of an unrelated class',
      code: 'new SomeClass.resolve()',
    },
    { name: 'not a static', code: 'new Promise.Foo()' },
    { name: 'dynamic key', code: 'new Promise[key]()' },
  ],
  invalid: [
    ...(
      [
        'resolve',
        'reject',
        'all',
        'allSettled',
        'any',
        'race',
        'try',
        'withResolvers',
      ] as const
    ).map((m) => ({
      name: `new Promise.${m}`,
      code: `new Promise.${m}()`,
      output: `Promise.${m}()`,
      errors: [{ messageId: 'newStatic' as const, data: { name: m } }],
    })),
    {
      name: 'inside a function',
      code: `
        function foo() {
          var a = getA()
          return new Promise.resolve(a)
        }
      `,
      output: `
        function foo() {
          var a = getA()
          return Promise.resolve(a)
        }
      `,
      errors: [{ messageId: 'newStatic' }],
    },
    {
      name: 'string key',
      code: "new Promise['resolve'](1)",
      output: "Promise['resolve'](1)",
      errors: [{ messageId: 'newStatic' }],
    },
    {
      name: 'extra whitespace after new',
      code: 'new   Promise.resolve(1)',
      output: 'Promise.resolve(1)',
      errors: [{ messageId: 'newStatic' }],
    },
    {
      name: 'no argument list is not fixed',
      code: 'new Promise.resolve',
      output: null,
      errors: [{ messageId: 'newStatic' }],
    },
    {
      name: 'parenthesised callee is not fixed',
      code: 'new (Promise.resolve)(1)',
      output: null,
      errors: [{ messageId: 'newStatic' }],
    },
  ],
});
