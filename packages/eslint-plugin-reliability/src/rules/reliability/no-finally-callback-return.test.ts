/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noFinallyCallbackReturn } from './no-finally-callback-return';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-finally-callback-return', noFinallyCallbackReturn, {
  valid: [
    { name: 'bare return', code: 'p.finally(() => { return; });' },
    {
      name: 'returned call is awaited by finally',
      code: 'p.finally(() => { return cleanup(); });',
    },
    {
      name: 'returned await',
      code: 'p.finally(async () => { return await cleanup(); });',
    },
    {
      name: 'returned variable',
      code: 'p.finally(() => { return pending; });',
    },
    { name: 'returned member', code: 'p.finally(() => { return a.b; });' },
    {
      name: 'logical with a call',
      code: 'p.finally(() => { return x || 2; });',
    },
    {
      name: 'conditional with a call',
      code: 'p.finally(() => { return x ? f() : 2; });',
    },
    {
      name: 'conditional, call in the else',
      code: 'p.finally(() => { return x ? 1 : f(); });',
    },
    {
      name: 'logical, call on the right',
      code: 'p.finally(() => { return 1 || f(); });',
    },
    { name: 'expression-bodied arrow', code: 'p.finally(() => 2);' },
    { name: 'identifier callback', code: 'p.finally(cleanup);' },
    { name: 'no callback', code: 'p.finally();' },
    { name: 'not finally', code: 'p.then(() => { return 2; });' },
    {
      name: 'plain function named finally',
      code: 'finally_(() => { return 2; });',
    },
    {
      name: 'return inside a nested function',
      code: 'p.finally(() => { run(() => { return 2; }); });',
    },
    {
      name: 'return inside a nested declaration',
      code: 'p.finally(() => { function f() { return 2; } });',
    },
    {
      name: 'return inside a nested function expression',
      code: 'p.finally(() => { run(function () { return 2; }); });',
    },
    { name: 'dynamic method', code: 'p[m](() => { return 2; });' },
    // Cases from eslint-plugin-promise's own tests (no options).
    {
      name: 'upstream: Promise.resolve(1).finally(() => { console.log(2) })',
      code: 'Promise.resolve(1).finally(() => { console.log(2) })',
    },
    {
      name: 'upstream: Promise.reject(4).finally(() => { console.log(2) })',
      code: 'Promise.reject(4).finally(() => { console.log(2) })',
    },
    {
      name: 'upstream: Promise.reject(4).finally(() => {})',
      code: 'Promise.reject(4).finally(() => {})',
    },
    {
      name: 'upstream: myPromise.finally(() => {});',
      code: 'myPromise.finally(() => {});',
    },
    {
      name: 'upstream: Promise.resolve(1).finally(function () { })',
      code: 'Promise.resolve(1).finally(function () { })',
    },
  ],
  invalid: [
    {
      name: 'string literal',
      code: "p.finally(() => { return 'done'; });",
      errors: [{ messageId: 'finallyReturn' }],
    },
    {
      name: 'object, array, template',
      code: 'p.finally(() => { if (a) return {}; if (b) return []; return `x`; });',
      errors: [
        { messageId: 'finallyReturn' },
        { messageId: 'finallyReturn' },
        { messageId: 'finallyReturn' },
      ],
    },
    {
      name: 'functions',
      code: 'p.finally(() => { if (a) return () => 1; return function () {}; });',
      errors: [{ messageId: 'finallyReturn' }, { messageId: 'finallyReturn' }],
    },
    {
      name: 'operators',
      code: 'p.finally(() => { if (a) return -x; if (b) return x + 1; return i++; });',
      errors: [
        { messageId: 'finallyReturn' },
        { messageId: 'finallyReturn' },
        { messageId: 'finallyReturn' },
      ],
    },
    {
      name: 'undefined',
      code: 'p.finally(() => { return undefined; });',
      errors: [{ messageId: 'finallyReturn' }],
    },
    {
      name: 'logical and conditional of plain values',
      code: 'p.finally(() => { if (a) return 1 || 2; return x ? 1 : 2; });',
      errors: [{ messageId: 'finallyReturn' }, { messageId: 'finallyReturn' }],
    },
    {
      name: 'return nested in blocks and try',
      code: 'p.finally(function () { try { for (;;) { return 1; } } catch (e) { log(e); } });',
      errors: [{ messageId: 'finallyReturn' }],
    },
    {
      name: 'optional call',
      code: 'p?.finally(() => { return 2; });',
      errors: [{ messageId: 'finallyReturn' }],
    },
    {
      name: 'computed property',
      code: "p['finally'](() => { return 2; });",
      errors: [{ messageId: 'finallyReturn' }],
    },
    {
      name: 'identifier that is not undefined',
      code: 'p.finally(() => { return 1; return value; });',
      errors: [{ messageId: 'finallyReturn' }],
    },
    // Cases from eslint-plugin-promise's own tests (no options).
    {
      name: 'upstream: Promise.resolve(1).finally(() => { return 2 })',
      code: 'Promise.resolve(1).finally(() => { return 2 })',
      errors: [{ messageId: 'finallyReturn' }],
    },
    {
      name: 'upstream: Promise.reject(0).finally(() => { return 2 })',
      code: 'Promise.reject(0).finally(() => { return 2 })',
      errors: [{ messageId: 'finallyReturn' }],
    },
    {
      name: 'upstream: myPromise.finally(() => { return 2 });',
      code: 'myPromise.finally(() => { return 2 });',
      errors: [{ messageId: 'finallyReturn' }],
    },
    {
      name: 'upstream: Promise.resolve(1).finally(function () { return 2 })',
      code: 'Promise.resolve(1).finally(function () { return 2 })',
      errors: [{ messageId: 'finallyReturn' }],
    },
  ],
});
