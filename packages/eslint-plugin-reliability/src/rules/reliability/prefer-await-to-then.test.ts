/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { preferAwaitToThen } from './prefer-await-to-then';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('prefer-await-to-then', preferAwaitToThen, {
  valid: [
    { name: 'top level then', code: 'p.then(f);' },
    { name: 'top level chain', code: 'p.then(f).catch(g).finally(h);' },
    {
      name: 'plain function call named then',
      code: 'function f() { then(g); }',
    },
    { name: 'not a promise method', code: 'function f() { p.map(g); }' },
    { name: 'dynamic property', code: 'function f() { p[m](g); }' },
    {
      name: 'awaited chain',
      code: 'async function f() { await p.then(g).catch(h); }',
    },
    { name: 'yielded chain', code: 'function* f() { yield p.then(g); }' },
    {
      name: 'inside a constructor callback',
      code: 'class A { constructor() { run(() => p.then(g)); } }',
    },
    {
      name: 'cypress chain with a call',
      code: 'function f() { cy.get(x).find(y).then(g); }',
    },
    { name: 'cypress direct', code: 'function f() { cy.then(g); }' },
    // Cases from eslint-plugin-promise's own tests (no options).
    {
      name: 'upstream: async function hi() { await thing() }',
      code: 'async function hi() { await thing() }',
    },
    {
      name: 'upstream: async function hi() { await thing().then() }',
      code: 'async function hi() { await thing().then() }',
    },
    {
      name: 'upstream: async function hi() { await thing().catch() }',
      code: 'async function hi() { await thing().catch() }',
    },
    {
      name: 'upstream: async function hi() { await thing().finally() }',
      code: 'async function hi() { await thing().finally() }',
    },
    {
      name: 'upstream: function hi() { cy.get(".myClass").then(go) }',
      code: 'function hi() { cy.get(".myClass").then(go) }',
    },
    {
      name: 'upstream: function hi() { cy.get("button").click().then() }',
      code: 'function hi() { cy.get("button").click().then() }',
    },
    {
      name: 'upstream: function * hi() { yield thing().then() }',
      code: 'function * hi() { yield thing().then() }',
    },
    {
      name: 'upstream: a = async () => (await something())',
      code: 'a = async () => (await something())',
    },
    {
      name: 'upstream: a = async () => { try { await something() } catch (error) { ',
      code: 'a = async () => {\n      try { await something() } catch (error) { somethingElse() }\n    }',
    },
    {
      name: 'upstream: something().then(async () => await somethingElse())',
      code: 'something().then(async () => await somethingElse())',
    },
    {
      name: 'upstream: function foo() { hey.somethingElse(x => {}) }',
      code: 'function foo() { hey.somethingElse(x => {}) }',
    },
    {
      name: 'upstream: const isThenable = (obj) => { return obj && typeof obj.then ',
      code: "const isThenable = (obj) => {\n      return obj && typeof obj.then === 'function';\n    };",
    },
    {
      name: 'upstream: function isThenable(obj) { return obj && typeof obj.then ===',
      code: "function isThenable(obj) {\n      return obj && typeof obj.then === 'function';\n    }",
    },
    {
      name: 'upstream: class Foo { constructor () { doSomething.then(abc); } }',
      code: 'class Foo {\n      constructor () {\n        doSomething.then(abc);\n      }\n    }',
    },
  ],
  invalid: [
    {
      name: 'arrow function',
      code: 'const f = () => p.then(g);',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'method that is not a constructor',
      code: 'class A { m() { return p.then(g); } }',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'optional call',
      code: 'function f() { p?.then(g); }',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'computed catch',
      code: "function f() { p['catch'](g); }",
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'a member chain not rooted at cy',
      code: 'function f() { cypress.get(x).then(g); }',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'a call chain not rooted at an identifier',
      code: 'function f() { get().then(g); }',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'await in a sibling does not cover this chain',
      code: 'async function f() { await a; p.then(g); }',
      errors: [{ messageId: 'preferAwait' }],
    },
    // Cases from eslint-plugin-promise's own tests (no options).
    {
      name: 'upstream: function foo() { hey.then(x => {}) }',
      code: 'function foo() { hey.then(x => {}) }',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'upstream: function foo() { hey.then(function() { }).then() }',
      code: 'function foo() { hey.then(function() { }).then() }',
      errors: [{ messageId: 'preferAwait' }, { messageId: 'preferAwait' }],
    },
    {
      name: 'upstream: function foo() { hey.then(function() { }).then(x).catch() }',
      code: 'function foo() { hey.then(function() { }).then(x).catch() }',
      errors: [
        { messageId: 'preferAwait' },
        { messageId: 'preferAwait' },
        { messageId: 'preferAwait' },
      ],
    },
    {
      name: 'upstream: async function a() { hey.then(function() { }).then(function(',
      code: 'async function a() { hey.then(function() { }).then(function() { }) }',
      errors: [{ messageId: 'preferAwait' }, { messageId: 'preferAwait' }],
    },
    {
      name: 'upstream: function foo() { hey.catch(x => {}) }',
      code: 'function foo() { hey.catch(x => {}) }',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'upstream: function foo() { hey.finally(x => {}) }',
      code: 'function foo() { hey.finally(x => {}) }',
      errors: [{ messageId: 'preferAwait' }],
    },
  ],
});
