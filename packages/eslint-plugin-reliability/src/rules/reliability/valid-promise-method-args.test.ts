/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { validPromiseMethodArgs } from './valid-promise-method-args';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('valid-promise-method-args', validPromiseMethodArgs, {
  valid: [
    { name: 'RSVP label on then', code: 'p.then(a, b, "label")' },
    { name: 'RSVP label on catch', code: 'p.catch(fn, "label")' },
    { name: 'RSVP label on finally', code: 'p.finally(fn, "label")' },
    {
      name: 'allows Promise.resolve with no argument',
      code: 'Promise.resolve()',
    },
    {
      name: 'allows Promise.resolve with a number',
      code: 'Promise.resolve(1)',
    },
    {
      name: 'allows Promise.resolve with an object literal',
      code: 'Promise.resolve({})',
    },
    {
      name: 'allows Promise.resolve with a reference',
      code: 'Promise.resolve(referenceToSomething)',
    },
    {
      name: 'allows Promise.reject with no argument',
      code: 'Promise.reject()',
    },
    { name: 'allows Promise.reject with a number', code: 'Promise.reject(1)' },
    {
      name: 'allows Promise.reject with an object literal',
      code: 'Promise.reject({})',
    },
    {
      name: 'allows Promise.reject with a reference',
      code: 'Promise.reject(referenceToSomething)',
    },
    {
      name: 'allows Promise.reject with an Error call',
      code: 'Promise.reject(Error())',
    },
    {
      name: 'allows Promise.race with an empty array',
      code: 'Promise.race([])',
    },
    {
      name: 'allows Promise.race with an iterable reference',
      code: 'Promise.race(iterable)',
    },
    {
      name: 'allows Promise.race with an array of values',
      code: 'Promise.race([one, two, three])',
    },
    { name: 'allows Promise.all with an empty array', code: 'Promise.all([])' },
    {
      name: 'allows Promise.all with an iterable reference',
      code: 'Promise.all(iterable)',
    },
    {
      name: 'allows Promise.all with an array of values',
      code: 'Promise.all([one, two, three])',
    },
    {
      name: 'allows Promise.allSettled with an empty array',
      code: 'Promise.allSettled([])',
    },
    {
      name: 'allows Promise.allSettled with an iterable reference',
      code: 'Promise.allSettled(iterable)',
    },
    {
      name: 'allows Promise.allSettled with an array of values',
      code: 'Promise.allSettled([one, two, three])',
    },
    { name: 'allows Promise.any with an empty array', code: 'Promise.any([])' },
    {
      name: 'allows Promise.any with an iterable reference',
      code: 'Promise.any(iterable)',
    },
    {
      name: 'allows Promise.any with an array of values',
      code: 'Promise.any([one, two, three])',
    },
    {
      name: 'allows then on a call result with a named handler',
      code: 'somePromise().then(success)',
    },
    {
      name: 'allows then on a call result with fulfilment and rejection handlers',
      code: 'somePromise().then(success, failure)',
    },
    {
      name: 'allows then on a reference with an arrow handler',
      code: 'promiseReference.then(() => {})',
    },
    {
      name: 'allows then on a reference with fulfilment and rejection handlers',
      code: 'promiseReference.then(() => {}, () => {})',
    },
    {
      name: 'allows catch on a call result with a named handler',
      code: 'somePromise().catch(callback)',
    },
    {
      name: 'allows catch on a call result with an arrow handler with a parameter',
      code: 'somePromise().catch(err => {})',
    },
    {
      name: 'allows catch on a reference with a named handler',
      code: 'promiseReference.catch(callback)',
    },
    {
      name: 'allows catch on a reference with an arrow handler with a parameter',
      code: 'promiseReference.catch(err => {})',
    },
    {
      name: 'allows finally on a call result with a named handler',
      code: 'somePromise().finally(callback)',
    },
    {
      name: 'allows finally on a call result with an arrow handler',
      code: 'somePromise().finally(() => {})',
    },
    {
      name: 'allows finally on a reference with a named handler',
      code: 'promiseReference.finally(callback)',
    },
    {
      name: 'allows finally on a reference with an arrow handler',
      code: 'promiseReference.finally(() => {})',
    },
    {
      name: 'allows a full promise chain with valid arguments',
      code: `
      Promise.all([
        Promise.resolve(1),
        Promise.resolve(2),
        Promise.reject(Error()),
      ])
        .then(console.log)
        .catch(console.error)
        .finally(console.log)
    `,
    },
    {
      name: 'spread arguments',
      code: 'p.then(...handlers); Promise.all(...lists)',
    },
    {
      name: 'static name on another object',
      code: 'client.all(a, b); client.resolve(a, b)',
    },
    { name: 'static on a non-Promise chain', code: 'p.then(a).race(x, y)' },
    { name: 'computed dynamic name', code: 'p[name](a, b, c)' },
    { name: 'plain function call', code: 'then(); catch_(a, b)' },
    {
      name: 'inherited property names',
      code: 'p.constructor(a, b); p.toString(1)',
    },
    { name: 'withResolvers', code: 'Promise.withResolvers()' },
    { name: 'optional chain, valid', code: 'p?.then(a, b)' },
  ],
  invalid: [
    {
      name: 'resolve 2',
      code: 'Promise.resolve(1, 2)',
      errors: [
        {
          messageId: 'invalidArgCount',
          data: { name: 'resolve', expected: '0 or 1', received: '2' },
        },
      ],
    },
    {
      name: 'resolve 5',
      code: 'Promise.resolve({}, function() {}, 1, 2, 3)',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'reject 3',
      code: 'Promise.reject(1, 2, 3)',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'reject 4',
      code: 'Promise.reject({}, function() {}, 1, 2)',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'race 2',
      code: 'Promise.race(1, 2)',
      errors: [
        {
          messageId: 'invalidArgCount',
          data: { name: 'race', expected: '1', received: '2' },
        },
      ],
    },
    {
      name: 'race 5',
      code: 'Promise.race({}, function() {}, 1, 2, 3)',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'all 3',
      code: 'Promise.all(1, 2, 3)',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'all 4',
      code: 'Promise.all({}, function() {}, 1, 2)',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'allSettled 3',
      code: 'Promise.allSettled(1, 2, 3)',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'allSettled 4',
      code: 'Promise.allSettled({}, function() {}, 1, 2)',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'any 3',
      code: 'Promise.any(1, 2, 3)',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'any 4',
      code: 'Promise.any({}, function() {}, 1, 2)',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'all with none',
      code: 'Promise.all()',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'then on a call',
      code: 'somePromise().then()',
      errors: [
        {
          messageId: 'invalidArgCount',
          data: { name: 'then', expected: '1 or 2', received: '0' },
        },
      ],
    },
    {
      name: 'then 3 on a call',
      code: 'somePromise().then(() => {}, () => {}, () => {})',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'then on a reference',
      code: 'promiseReference.then()',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'then 3 on a reference',
      code: 'promiseReference.then(() => {}, () => {}, () => {})',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'catch none',
      code: 'somePromise().catch()',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'catch 2',
      code: 'somePromise().catch(() => {}, () => {})',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'catch none on a reference',
      code: 'promiseReference.catch()',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'catch 2 on a reference',
      code: 'promiseReference.catch(() => {}, () => {})',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'finally none',
      code: 'somePromise().finally()',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'finally 2',
      code: 'somePromise().finally(() => {}, () => {})',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'finally none on a reference',
      code: 'promiseReference.finally()',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'finally 2 on a reference',
      code: 'promiseReference.finally(() => {}, () => {})',
      errors: [{ messageId: 'invalidArgCount' }],
    },
    {
      name: 'string key',
      code: "p['then']()",
      errors: [{ messageId: 'invalidArgCount' }],
    },
  ],
});
