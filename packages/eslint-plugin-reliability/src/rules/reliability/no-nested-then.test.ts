/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noNestedThen } from './no-nested-then';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-nested-then', noNestedThen, {
  valid: [
    { name: 'then outside any callback', code: 'a.then(f).then(g).catch(h);' },
    {
      name: 'then inside a callback of another method',
      code: 'run(function () { a.then(b); });',
    },
    {
      name: 'then inside a finally callback',
      code: 'p.finally(() => a.then(b));',
    },
    {
      name: 'nested call is not a chain call',
      code: 'p.then(() => a.map(b));',
    },
    { name: 'dynamic property', code: 'p.then(() => a[m](b));' },
    {
      name: 'computed then is still then',
      code: "p.then((x) => a['then'](g(x)));",
    },
    {
      name: 'declared in a local const',
      code: 'p.then(() => { const c = 1; return a.then(() => c); });',
    },
    {
      name: 'second argument reads the parameter',
      code: 'p.then(null, (e) => a.catch(() => log(e)));',
    },
    // Found in the wild (dataloader resources/watch.js): the `.catch()` has no
    // outer variable, but the `.then()` that follows it in the same chain does.
    {
      name: 'a later link of the inner chain reads the parameter',
      code: "prev.then((prevSuccess) => exec('eslint').catch(() => false).then((success) => prevSuccess && success));",
    },
    // Found in the wild (nexe src/steps/artifacts.ts): the variable is a local
    // of a function BETWEEN the inner call and the enclosing callback.
    {
      name: 'reads a local of an intermediate function',
      code: 'read(dir).then((paths) => Promise.all(paths.map((file) => { const path = join(dir, file); return isDir(path).then((x) => (x ? read(path) : path)); })));',
    },
    // Cases from eslint-plugin-promise's own tests (no options).
    {
      name: 'upstream: Promise.resolve(4).then(function(x) { return x })',
      code: 'Promise.resolve(4).then(function(x) { return x })',
    },
    {
      name: 'upstream: Promise.reject(4).then(function(x) { return x })',
      code: 'Promise.reject(4).then(function(x) { return x })',
    },
    {
      name: 'upstream: Promise.resolve(4).then(function() {})',
      code: 'Promise.resolve(4).then(function() {})',
    },
    {
      name: 'upstream: Promise.reject(4).then(function() {})',
      code: 'Promise.reject(4).then(function() {})',
    },
    {
      name: 'upstream: doThing().then(function() { return 4 })',
      code: 'doThing().then(function() { return 4 })',
    },
    {
      name: 'upstream: doThing().then(function() { throw 4 })',
      code: 'doThing().then(function() { throw 4 })',
    },
    {
      name: 'upstream: doThing().then(null, function() { return 4 })',
      code: 'doThing().then(null, function() { return 4 })',
    },
    {
      name: 'upstream: doThing().then(null, function() { throw 4 })',
      code: 'doThing().then(null, function() { throw 4 })',
    },
    {
      name: 'upstream: doThing().catch(null, function() { return 4 })',
      code: 'doThing().catch(null, function() { return 4 })',
    },
    {
      name: 'upstream: doThing().catch(null, function() { throw 4 })',
      code: 'doThing().catch(null, function() { throw 4 })',
    },
    {
      name: 'upstream: doThing().then(() => 4)',
      code: 'doThing().then(() => 4)',
    },
    {
      name: 'upstream: doThing().then(() => { throw 4 })',
      code: 'doThing().then(() => { throw 4 })',
    },
    {
      name: 'upstream: doThing().then(()=>{}, () => 4)',
      code: 'doThing().then(()=>{}, () => 4)',
    },
    {
      name: 'upstream: doThing().then(()=>{}, () => { throw 4 })',
      code: 'doThing().then(()=>{}, () => { throw 4 })',
    },
    {
      name: 'upstream: doThing().catch(() => 4)',
      code: 'doThing().catch(() => 4)',
    },
    {
      name: 'upstream: doThing().catch(() => { throw 4 })',
      code: 'doThing().catch(() => { throw 4 })',
    },
    {
      name: 'upstream: var x = function() { return Promise.resolve(4) }',
      code: 'var x = function() { return Promise.resolve(4) }',
    },
    {
      name: 'upstream: function y() { return Promise.resolve(4) }',
      code: 'function y() { return Promise.resolve(4) }',
    },
    {
      name: 'upstream: function then() { return Promise.reject() }',
      code: 'function then() { return Promise.reject() }',
    },
    {
      name: 'upstream: doThing(function(x) { return Promise.reject(x) })',
      code: 'doThing(function(x) { return Promise.reject(x) })',
    },
    {
      name: 'upstream: doThing().then(function() { return Promise.all([a,b,c]) })',
      code: 'doThing().then(function() { return Promise.all([a,b,c]) })',
    },
    {
      name: 'upstream: doThing().then(function() { return Promise.resolve(4) })',
      code: 'doThing().then(function() { return Promise.resolve(4) })',
    },
    {
      name: 'upstream: doThing().then(() => Promise.resolve(4))',
      code: 'doThing().then(() => Promise.resolve(4))',
    },
    {
      name: 'upstream: doThing().then(() => Promise.all([a]))',
      code: 'doThing().then(() => Promise.all([a]))',
    },
    {
      name: 'upstream: doThing() .then(a => getB(a) .then(b => getC(a, b)) )',
      code: 'doThing()\n      .then(a => getB(a)\n        .then(b => getC(a, b))\n      )',
    },
    {
      name: 'upstream: doThing() .then(a => { const c = a * 2; return getB(c).then(',
      code: 'doThing()\n      .then(a => {\n        const c = a * 2;\n        return getB(c).then(b => getC(c, b))\n      })',
    },
  ],
  invalid: [
    {
      name: 'optional nested call',
      code: 'p.then(() => a?.then(b));',
      errors: [{ messageId: 'nestedThen' }],
    },
    {
      name: 'nested in a catch callback',
      code: 'p.catch((e) => a.then(b));',
      errors: [{ messageId: 'nestedThen' }],
    },
    {
      name: 'computed then',
      code: "p.then(() => a['then'](b));",
      errors: [{ messageId: 'nestedThen' }],
    },
    {
      name: 'inside a helper function in the callback',
      code: 'p.then(() => { run(function () { a.then(b); }); });',
      errors: [{ messageId: 'nestedThen' }],
    },
    {
      name: 'argument uses a variable of an outer callback only',
      code: 'p.then((a) => q.then((b) => r.then((c) => g(a, c))));',
      errors: [{ messageId: 'nestedThen' }],
    },
    {
      name: 'variable declared in a nested block is not a callback variable',
      code: 'p.then(() => { if (x) { const v = 1; a.then(() => v); } });',
      errors: [{ messageId: 'nestedThen' }],
    },
    // Cases from eslint-plugin-promise's own tests (no options).
    {
      name: 'upstream: doThing().then(function() { a.then() })',
      code: 'doThing().then(function() { a.then() })',
      errors: [{ messageId: 'nestedThen' }],
    },
    {
      name: 'upstream: doThing().then(function() { b.catch() })',
      code: 'doThing().then(function() { b.catch() })',
      errors: [{ messageId: 'nestedThen' }],
    },
    {
      name: 'upstream: doThing().then(function() { return a.then() })',
      code: 'doThing().then(function() { return a.then() })',
      errors: [{ messageId: 'nestedThen' }],
    },
    {
      name: 'upstream: doThing().then(function() { return b.catch() })',
      code: 'doThing().then(function() { return b.catch() })',
      errors: [{ messageId: 'nestedThen' }],
    },
    {
      name: 'upstream: doThing().then(() => { a.then() })',
      code: 'doThing().then(() => { a.then() })',
      errors: [{ messageId: 'nestedThen' }],
    },
    {
      name: 'upstream: doThing().then(() => { b.catch() })',
      code: 'doThing().then(() => { b.catch() })',
      errors: [{ messageId: 'nestedThen' }],
    },
    {
      name: 'upstream: doThing().then(() => a.then())',
      code: 'doThing().then(() => a.then())',
      errors: [{ messageId: 'nestedThen' }],
    },
    {
      name: 'upstream: doThing().then(() => b.catch())',
      code: 'doThing().then(() => b.catch())',
      errors: [{ messageId: 'nestedThen' }],
    },
    {
      name: 'upstream: doThing() .then(a => getB(a) .then(b => getC(b)) )',
      code: '\n      doThing()\n        .then(a => getB(a)\n          .then(b => getC(b))\n        )',
      errors: [{ messageId: 'nestedThen' }],
    },
    {
      name: 'upstream: doThing() .then(a => getB(a) .then(b => getC(a, b) .then(c =',
      code: '\n      doThing()\n        .then(a => getB(a)\n          .then(b => getC(a, b)\n            .then(c => getD(a, c))\n          )\n        )',
      errors: [{ messageId: 'nestedThen' }],
    },
  ],
});
