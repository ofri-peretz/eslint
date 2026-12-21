/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noCallbackInPromise } from './no-callback-in-promise';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-callback-in-promise', noCallbackInPromise, {
  valid: [
    { name: 'then with a non-callback identifier', code: 'a.then(handler);' },
    { name: 'then with a function', code: 'a.then(() => ok());' },
    { name: 'then with no arguments', code: 'a.then();' },
    { name: 'then with a literal', code: 'a.then(1);' },
    { name: 'plain function named then', code: 'then(cb);' },
    { name: 'finally with cb is not a then/catch', code: 'a.finally(cb);' },
    { name: 'cb in a finally callback', code: 'a.finally(() => cb());' },
    { name: 'cb in a method callback', code: 'run(() => cb());' },
    {
      name: 'Express: .catch(next) forwards to the error middleware',
      code: 'app.get("/", (req, res, next) => { load().then((d) => res.json(d)).catch(next); });',
    },
    {
      name: 'Express: .catch(err => next(err))',
      code: 'app.get("/", (req, res, next) => { load().then((d) => res.json(d)).catch((err) => next(err)); });',
    },
    {
      name: 'Express: function-expression catch handler calling next(err)',
      code: 'function mw(req, res, next) { load().catch(function (err) { next(err); }); }',
    },
    {
      name: 'Express: async middleware with .catch(next)',
      code: 'const mw = async (req, res, next) => { await prep(); run().catch(next); };',
    },
    {
      name: 'method named cb is not the callback',
      code: 'a.then(() => obj.cb());',
    },
    { name: 'callee is a call result', code: 'a.then(() => f()());' },
    {
      name: 'callee is a function expression',
      code: 'a.then(() => (function () {})());',
    },
    { name: 'cb in a plain function inside nothing', code: 'cb();' },
    {
      name: 'then-named plain function takes a callback',
      code: 'then(() => cb());',
    },
    {
      name: 'deferred through a member timer',
      code: 'a.then(() => window.setTimeout(() => cb()));',
    },
    {
      name: 'deferred but two levels down',
      code: 'a.then(() => { setTimeout(() => { run(() => cb()); }); });',
    },
    // Cases from eslint-plugin-promise's own tests (no options).
    {
      name: 'upstream: function thing(cb) { cb() }',
      code: 'function thing(cb) { cb() }',
    },
    {
      name: 'upstream: doSomething(function(err) { cb(err) })',
      code: 'doSomething(function(err) { cb(err) })',
    },
    {
      name: 'upstream: function thing(callback) { callback() }',
      code: 'function thing(callback) { callback() }',
    },
    {
      name: 'upstream: doSomething(function(err) { callback(err) })',
      code: 'doSomething(function(err) { callback(err) })',
    },
    {
      name: 'upstream: whatever.then((err) => { process.nextTick(() => cb()) })',
      code: 'whatever.then((err) => { process.nextTick(() => cb()) })',
    },
    {
      name: 'upstream: whatever.then((err) => { setImmediate(() => cb()) })',
      code: 'whatever.then((err) => { setImmediate(() => cb()) })',
    },
    {
      name: 'upstream: whatever.then((err) => setImmediate(() => cb()))',
      code: 'whatever.then((err) => setImmediate(() => cb()))',
    },
    {
      name: 'upstream: whatever.then((err) => process.nextTick(() => cb()))',
      code: 'whatever.then((err) => process.nextTick(() => cb()))',
    },
    {
      name: 'upstream: whatever.then((err) => process.nextTick(cb))',
      code: 'whatever.then((err) => process.nextTick(cb))',
    },
    {
      name: 'upstream: whatever.then((err) => setImmediate(cb))',
      code: 'whatever.then((err) => setImmediate(cb))',
    },
    {
      name: 'upstream: let thing = (cb) => cb()',
      code: 'let thing = (cb) => cb()',
    },
    {
      name: 'upstream: doSomething(err => cb(err))',
      code: 'doSomething(err => cb(err))',
    },
    {
      name: 'upstream: while (!(step = call(next, iterator)).done) { if (result !==',
      code: 'while (!(step = call(next, iterator)).done) {\n       if (result !== undefined) break;\n     }',
    },
    {
      name: 'upstream: function hasCallbackArg(callback) { console.log(callback); }',
      code: 'function hasCallbackArg(callback) {\n       console.log(callback);\n     }',
    },
  ],
  invalid: [
    {
      name: 'true positive: next that is not a parameter of an enclosing function',
      code: 'a.catch(next);',
      errors: [{ messageId: 'callbackInPromise' }],
    },
    {
      name: 'true positive: next called from catch when no enclosing function receives it',
      code: 'a.catch((err) => next(err));',
      errors: [{ messageId: 'callbackInPromise' }],
    },
    {
      name: 'true positive: next called from a then callback inside a middleware',
      code: 'function mw(req, res, next) { load().then((d) => next(d)); }',
      errors: [{ messageId: 'callbackInPromise' }],
    },
    {
      name: 'true positive: cb is not exempt even when it is a parameter',
      code: 'function f(cb) { load().catch(cb); }',
      errors: [{ messageId: 'callbackInPromise' }],
    },
    {
      name: 'optional chain then with cb',
      code: 'a?.then(cb);',
      errors: [{ messageId: 'callbackInPromise' }],
    },
    {
      name: 'next and done',
      code: 'a.then(next).catch(done);',
      errors: [
        { messageId: 'callbackInPromise' },
        { messageId: 'callbackInPromise' },
      ],
    },
    {
      name: 'cb nested in a helper inside the callback',
      code: 'a.then(() => { run(() => cb()); });',
      errors: [{ messageId: 'callbackInPromise' }],
    },
    {
      name: 'timer name that is not deferred still counts',
      code: 'a.then(() => { retry(() => cb()); });',
      errors: [{ messageId: 'callbackInPromise' }],
    },
    {
      name: 'cb in the second argument of then',
      code: 'a.then(ok, (e) => cb(e));',
      errors: [{ messageId: 'callbackInPromise' }],
    },
    {
      name: 'cb inside a function inside a plain function inside a then callback',
      code: 'a.then(function () { return function () { return () => done(); }; });',
      errors: [{ messageId: 'callbackInPromise' }],
    },
    {
      name: 'cb in a nested function declaration inside the callback',
      code: 'a.then(function () { function inner() { cb(); } });',
      errors: [{ messageId: 'callbackInPromise' }],
    },
    // Cases from eslint-plugin-promise's own tests (no options).
    {
      name: 'upstream: a.then(cb)',
      code: 'a.then(cb)',
      errors: [{ messageId: 'callbackInPromise' }],
    },
    {
      name: 'upstream: a.then(() => cb())',
      code: 'a.then(() => cb())',
      errors: [{ messageId: 'callbackInPromise' }],
    },
    {
      name: 'upstream: a.then(function(err) { cb(err) })',
      code: 'a.then(function(err) { cb(err) })',
      errors: [{ messageId: 'callbackInPromise' }],
    },
    {
      name: 'upstream: a.then(function(data) { cb(data) }, function(err) { cb(err) ',
      code: 'a.then(function(data) { cb(data) }, function(err) { cb(err) })',
      errors: [
        { messageId: 'callbackInPromise' },
        { messageId: 'callbackInPromise' },
      ],
    },
    {
      name: 'upstream: a.catch(function(err) { cb(err) })',
      code: 'a.catch(function(err) { cb(err) })',
      errors: [{ messageId: 'callbackInPromise' }],
    },
    {
      name: 'upstream: a.then(callback)',
      code: 'a.then(callback)',
      errors: [{ messageId: 'callbackInPromise' }],
    },
    {
      name: 'upstream: a.then(() => callback())',
      code: 'a.then(() => callback())',
      errors: [{ messageId: 'callbackInPromise' }],
    },
    {
      name: 'upstream: a.then(function(err) { callback(err) })',
      code: 'a.then(function(err) { callback(err) })',
      errors: [{ messageId: 'callbackInPromise' }],
    },
    {
      name: 'upstream: a.then(function(data) { callback(data) }, function(err) { ca',
      code: 'a.then(function(data) { callback(data) }, function(err) { callback(err) })',
      errors: [
        { messageId: 'callbackInPromise' },
        { messageId: 'callbackInPromise' },
      ],
    },
    {
      name: 'upstream: a.catch(function(err) { callback(err) })',
      code: 'a.catch(function(err) { callback(err) })',
      errors: [{ messageId: 'callbackInPromise' }],
    },
  ],
});

describe('no-callback-in-promise: test files', () => {
  const code = 'save().then(() => done()).catch(done);';
  ruleTester.run('no-callback-in-promise (test files)', noCallbackInPromise, {
    valid: [
      { name: 'done in a test directory', code, filename: 'test/unit.js' },
      {
        name: 'done in a *.test.js file',
        code,
        filename: 'src/promises.test.js',
      },
    ],
    invalid: [
      {
        name: 'ignoreTestFiles: false reports test files',
        code,
        filename: 'test/unit.js',
        options: [{ ignoreTestFiles: false }],
        errors: [
          { messageId: 'callbackInPromise' },
          { messageId: 'callbackInPromise' },
        ],
      },
    ],
  });
});
