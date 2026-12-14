/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noDoublePromiseSettle } from './no-double-promise-settle';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-double-promise-settle', noDoublePromiseSettle, {
  valid: [
    {
      name: 'single resolve',
      code: 'new Promise((resolve) => { resolve(1); });',
    },
    {
      name: 'return after first',
      code: 'new Promise((resolve, reject) => { if (a) { resolve(1); return; } reject(2); });',
    },
    {
      name: 'if else',
      code: 'new Promise((resolve, reject) => { if (a) resolve(1); else reject(2); });',
    },
    {
      name: 'return resolve',
      code: 'new Promise((resolve, reject) => { if (a) return resolve(1); reject(2); });',
    },
    {
      name: 'throw after',
      code: 'new Promise((resolve) => { if (a) { resolve(1); throw e; } resolve(2); });',
    },
    {
      name: 'not Promise',
      code: 'new Foo((resolve) => { resolve(1); resolve(2); });',
    },
    {
      name: 'shadowed Promise',
      code: 'const Promise = Foo; new Promise((resolve) => { resolve(1); resolve(2); });',
    },
    { name: 'executor not inline', code: 'new Promise(run);' },
    { name: 'two args', code: 'new Promise((r) => { r(1); r(2); }, x);' },
    {
      name: 'reassigned resolver',
      code: 'new Promise((resolve) => { resolve = f; resolve(1); resolve(2); });',
    },
    { name: 'expression body', code: 'new Promise((resolve) => resolve(1));' },
    {
      name: 'other call',
      code: 'new Promise((resolve) => { log(1); log(2); resolve(1); });',
    },
    { name: 'no params', code: 'new Promise(() => { foo(); foo(); });' },
    {
      name: 'destructured param',
      code: 'new Promise(({ a }) => { a(); a(); });',
    },
    {
      name: 'member call is not a resolver',
      code: 'new Promise((resolve) => { resolve(1); o.resolve(2); });',
    },
    {
      name: 'loop not followed',
      code: 'new Promise((resolve) => { for (const x of xs) resolve(x); });',
    },
    {
      name: 'both branches exit',
      code: 'new Promise((resolve) => { if (a) { resolve(1); return; } else { resolve(2); return; } resolve(3); });',
    },
    {
      name: 'generator',
      code: 'new Promise(function* (resolve) { resolve(1); resolve(2); });',
    },
    {
      name: 'non-call argument',
      code: 'new Promise((resolve) => { resolve(1); (0, foo)(); });',
    },
  ],
  invalid: [
    {
      name: 'two resolves',
      code: 'new Promise((resolve) => { resolve(1); resolve(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'resolve then reject',
      code: 'new Promise((resolve, reject) => { resolve(1); reject(new Error("x")); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'branch falls through',
      code: 'new Promise(function (resolve, reject) { if (a) resolve(1); reject(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'second in return',
      code: 'new Promise((resolve, reject) => { resolve(1); return reject(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'nested block',
      code: 'new Promise((resolve) => { { resolve(1); } resolve(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'else branch settles',
      code: 'new Promise((resolve, reject) => { if (a) { return; } else { resolve(1); } reject(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
  ],
});
