/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noNewPromise } from './no-new-promise';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-new-promise', noNewPromise, {
  valid: [
    {
      name: 'allows Promise.resolve() because it does not construct a promise',
      code: 'Promise.resolve()',
    },
    {
      name: 'allows Promise.reject() because it does not construct a promise',
      code: 'Promise.reject()',
    },
    {
      name: 'allows Promise.all() because it does not construct a promise',
      code: 'Promise.all()',
    },
    { name: 'allows constructing an unrelated class', code: 'new Horse()' },
    {
      name: 'allows constructing a class whose name merely starts with Promise',
      code: 'new PromiseLikeThing()',
    },
    {
      name: 'allows new Promise.resolve() because the callee is a member, not the Promise constructor',
      code: 'new Promise.resolve()',
    },
    {
      name: 'allows a namespaced Promise constructor because only the global Promise is targeted',
      code: 'new ns.Promise(() => {})',
    },
  ],
  invalid: [
    {
      name: 'function executor',
      code: 'var x = new Promise(function (x, y) {})',
      errors: [{ messageId: 'newPromise' }],
    },
    {
      name: 'no arguments',
      code: 'new Promise()',
      errors: [{ messageId: 'newPromise' }],
    },
    {
      name: 'nested call',
      code: 'Thing(new Promise(() => {}))',
      errors: [{ messageId: 'newPromise' }],
    },
  ],
});
