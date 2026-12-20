/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noRedundantPromiseWrap } from '../../rules/maintainability/no-redundant-promise-wrap';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-redundant-promise-wrap', noRedundantPromiseWrap, {
  valid: [
    {
      name: 'a top-level CommonJS return is outside any function',
      code: 'return Promise.resolve(1);',
      languageOptions: {
        sourceType: 'script',
        parserOptions: { ecmaFeatures: { globalReturn: true } },
      },
    },
    {
      name: 'a non-async function must return a promise itself',
      code: 'function f() { return Promise.resolve(1); }',
    },
    { name: 'a non-async arrow', code: 'const f = () => Promise.reject(e);' },
    {
      name: 'an async function returning the value',
      code: 'async function f() { return 1; }',
    },
    {
      name: 'Promise.resolve used as a value, not returned',
      code: 'async function f() { const p = Promise.resolve(1); return p; }',
    },
    {
      name: 'returned from a nested plain callback',
      code: 'async function f() { return xs.map(() => { return Promise.resolve(1); }); }',
    },
    {
      name: 'an async generator',
      code: 'async function* f() { return Promise.resolve(1); }',
    },
    {
      name: 'another object with resolve',
      code: 'async function f() { return Q.resolve(1); }',
    },
    {
      name: 'Promise.reject inside a try with a catch: a throw would be caught locally',
      code: 'async function f() { try { return Promise.reject(e); } catch (err) { log(err); } }',
    },
    {
      name: 'a computed key that is not a static string',
      code: 'async function f() { return Promise[k](1); }',
    },
    {
      name: 'a combinator, not a wrap',
      code: 'async function f() { return Promise.all([a()]); }',
    },
    {
      name: 'a plain function passed to a non-promise method',
      code: 'xs.map(function () { return Promise.resolve(1); });',
    },
    {
      name: 'a nested plain callback inside a then handler',
      code: 'p.then(function () { run(function () { return Promise.resolve(1); }); });',
    },
    {
      name: 'a then handler that returns a value',
      code: 'p.then(() => 1);',
    },
    {
      name: 'a third then argument is not a handler',
      code: 'p.then(a, b, () => Promise.resolve(1));',
    },
    {
      name: 'a finally handler is not a result handler',
      code: 'p.finally(() => Promise.resolve(1));',
    },
    {
      name: 'a reject returned from a then handler inside a local try/catch',
      code: 'p.then(() => { try { return Promise.reject(e); } catch (err) { log(err); } });',
    },
  ],
  invalid: [
    ...[
      [
        'then handler, function',
        'p.then(function () { return Promise.resolve(1); });',
      ],
      [
        'then handler, arrow block',
        'p.then(() => { return Promise.resolve(1); });',
      ],
      ['then handler, arrow expression', 'p.then(() => Promise.resolve(1));'],
      [
        'then rejection handler',
        'p.then(null, function () { return Promise.resolve(1); });',
      ],
      ['catch handler', 'p.catch(() => Promise.resolve(1));'],
      ['then handler rejecting', 'p.then(() => Promise.reject(e));'],
      [
        'catch handler rejecting',
        'p.catch(function () { return Promise.reject(e); });',
      ],
      [
        'handler with a branch',
        'p.then(function (x) { if (x) { return Promise.resolve(1); } throw e; });',
      ],
      [
        'handler bound once',
        'p.then((function () { return Promise.resolve(1); }).bind(this));',
      ],
      [
        'handler bound twice',
        'p.then((function () { return Promise.resolve(1); }).bind(a).bind(b));',
      ],
      [
        'handler inside a plain callback',
        'run(function () { p.then(function () { return Promise.resolve(1); }); });',
      ],
    ].map(([name, code]) => ({
      name: `${name}`,
      code,
      errors: [{ messageId: 'redundantWrap' as const }],
    })),
    {
      name: 'only the handler return is reported, not one in a nested plain callback',
      code: 'p.then(function () { run(function () { return Promise.resolve(1); }); return Promise.resolve(2); });',
      errors: [{ messageId: 'redundantWrap', line: 1, column: 78 }],
    },
    {
      name: 'Promise.resolve inside a try is still redundant',
      code: 'async function f() { try { return Promise.resolve(1); } catch (err) { log(err); } }',
      errors: [
        {
          messageId: 'redundantWrap',
          data: { method: 'resolve', fix: 'Return the value itself' },
        },
      ],
    },
    {
      name: 'Promise.reject in a catch block, which no local catch covers',
      code: 'async function f() { try { a(); } catch (err) { return Promise.reject(err); } }',
      errors: [
        {
          messageId: 'redundantWrap',
          data: {
            method: 'reject',
            fix: 'Throw the reason instead of returning Promise.reject',
          },
        },
      ],
    },
    {
      name: 'Promise.reject inside a try with only a finally',
      code: 'async function f() { try { return Promise.reject(e); } finally { done(); } }',
      errors: [
        {
          messageId: 'redundantWrap',
          data: {
            method: 'reject',
            fix: 'Throw the reason instead of returning Promise.reject',
          },
        },
      ],
    },
    {
      name: "the bracket spelling Promise['resolve']",
      code: "async function f() { return Promise['resolve'](1); }",
      errors: [
        {
          messageId: 'redundantWrap',
          data: { method: 'resolve', fix: 'Return the value itself' },
        },
      ],
    },
    {
      name: 'return Promise.resolve in an async function',
      code: 'async function f() { return Promise.resolve(1); }',
      errors: [
        {
          messageId: 'redundantWrap',
          data: { method: 'resolve', fix: 'Return the value itself' },
        },
      ],
    },
    {
      name: 'return Promise.reject inside a block of an async method',
      code: 'class C { async m() { if (x) { return Promise.reject(new Error("x")); } } }',
      errors: [
        {
          messageId: 'redundantWrap',
          data: {
            method: 'reject',
            fix: 'Throw the reason instead of returning Promise.reject',
          },
        },
      ],
    },
    {
      name: 'an async arrow whose body is Promise.resolve',
      code: 'const f = async () => Promise.resolve();',
      errors: [{ messageId: 'redundantWrap' }],
    },
  ],
});
