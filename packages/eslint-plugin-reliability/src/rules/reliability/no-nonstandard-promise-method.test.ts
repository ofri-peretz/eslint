/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noNonstandardPromiseMethod } from './no-nonstandard-promise-method';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-nonstandard-promise-method', noNonstandardPromiseMethod, {
  valid: [
    { name: 'allows the standard Promise.resolve', code: 'Promise.resolve()' },
    { name: 'allows the standard Promise.reject', code: 'Promise.reject()' },
    { name: 'allows the standard Promise.all', code: 'Promise.all()' },
    {
      name: 'allows a standard static accessed by string key',
      code: 'Promise["all"]',
    },
    {
      name: 'allows a dynamic computed key because its name is unknown',
      code: 'Promise[method];',
    },
    {
      name: 'allows reading Promise.prototype itself',
      code: 'Promise.prototype;',
    },
    {
      name: 'allows a dynamic computed key on the prototype',
      code: 'Promise.prototype[method];',
    },
    {
      name: 'allows a standard prototype method accessed by string key',
      code: 'Promise.prototype["then"];',
    },
    { name: 'allows the standard Promise.race', code: 'Promise.race()' },
    {
      name: 'allows the standard Promise.prototype.catch',
      code: 'var ctch = Promise.prototype.catch',
    },
    {
      name: 'allows the standard Promise.withResolvers',
      code: 'Promise.withResolvers()',
    },
    { name: 'allows the standard Promise.try', code: 'Promise.try(fn)' },
    {
      name: 'allows constructing a Promise with an executor',
      code: 'new Promise(function (resolve, reject) {})',
    },
    {
      name: 'allows resolve() on an unrelated class',
      code: 'SomeClass.resolve()',
    },
    {
      name: 'allows passing a standard static as an argument',
      code: 'doSomething(Promise.all)',
    },
    {
      name: 'allows Promise.prototype.constructor as a standard property',
      code: 'Promise.prototype.constructor',
    },
    {
      name: 'allows Promise.name as a standard function property',
      code: 'Promise.name',
    },
    {
      name: 'allows the standard Promise.prototype.finally',
      code: 'Promise.prototype.finally',
    },
    {
      name: 'allows a computed non-literal key on Promise',
      code: 'Promise[a + b]',
    },
    {
      name: 'allows Promise.prototype used as a key on another object',
      code: 'foo[Promise.prototype]',
    },
    {
      name: 'allows a computed non-literal key on the prototype',
      code: 'Promise.prototype[a + b]',
    },
    {
      name: 'allows calling the standard Promise.prototype.then',
      code: 'Promise.prototype.then()',
    },
  ],
  invalid: [
    {
      name: 'done',
      code: 'Promise.done()',
      errors: [{ messageId: 'nonStandard', data: { name: 'Promise.done' } }],
    },
    {
      name: 'something',
      code: 'Promise.something()',
      errors: [{ messageId: 'nonStandard' }],
    },
    {
      name: 'new on non-standard',
      code: 'new Promise.done()',
      errors: [{ messageId: 'nonStandard' }],
    },
    {
      name: 'in a return',
      code: `
        function foo() {
          var a = getA()
          return Promise.done(a)
        }
      `,
      errors: [{ messageId: 'nonStandard' }],
    },
    {
      name: 'as an argument',
      code: `
        function foo() {
          getA(Promise.done)
        }
      `,
      errors: [{ messageId: 'nonStandard' }],
    },
    {
      name: 'prototype method',
      code: 'var done = Promise.prototype.done',
      errors: [
        { messageId: 'nonStandard', data: { name: 'Promise.prototype.done' } },
      ],
    },
    {
      name: 'string key',
      code: 'Promise["done"];',
      errors: [{ messageId: 'nonStandard' }],
    },
    {
      name: 'prototype string key',
      code: 'Promise.prototype["done"];',
      errors: [{ messageId: 'nonStandard' }],
    },
  ],
});
