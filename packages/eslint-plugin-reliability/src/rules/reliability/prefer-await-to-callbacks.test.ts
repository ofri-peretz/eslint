/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { preferAwaitToCallbacks } from './prefer-await-to-callbacks';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('prefer-await-to-callbacks', preferAwaitToCallbacks, {
  valid: [
    {
      name: 'last param is not a callback name',
      code: 'function f(cb, data) {}',
    },
    { name: 'no params', code: 'function f() {}' },
    { name: 'destructured last param', code: 'function f({ cb }) {}' },
    { name: 'call with no arguments', code: 'run();' },
    { name: 'last argument is not a function', code: 'run(err);' },
    { name: 'function with no params', code: 'run(function () {});' },
    { name: 'first param is destructured', code: 'run(({ err }) => {});' },
    { name: 'first param is not an error', code: 'run((data, err) => {});' },
    { name: 'method called cb', code: 'obj.cb();' },
    { name: 'call result called', code: 'f()();' },
    { name: 'then handler', code: 'p.then((err) => log(err));' },
    { name: 'catch handler', code: 'p.catch((error) => log(error));' },
    { name: 'finally handler', code: 'p.finally((err) => log(err));' },
    {
      name: 'lodash two-argument iteration',
      code: 'lodash.filter(errors, (err) => err.ok);',
    },
    {
      name: 'underscore iteration',
      code: 'underscore.some(errors, (err) => err.ok);',
    },
    { name: 'yield', code: 'function* g() { yield run((err) => {}); }' },
    { name: 'await', code: 'async function g() { await run((err) => {}); }' },
    {
      name: 'dynamic method with a regular callback',
      code: 'obj[m]((data) => {});',
    },
    { name: 'a call result as callee', code: 'f()((data) => {});' },
    // Cases from eslint-plugin-promise's own tests (no options).
    {
      name: 'upstream: async function hi() { await thing().catch(err => console.log',
      code: 'async function hi() { await thing().catch(err => console.log(err)) }',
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
      name: 'upstream: dbConn.on("error", err => { console.error(err) })',
      code: 'dbConn.on("error", err => { console.error(err) })',
    },
    {
      name: 'upstream: dbConn.once("error", err => { console.error(err) })',
      code: 'dbConn.once("error", err => { console.error(err) })',
    },
    {
      name: 'upstream: heart(something => {})',
      code: 'heart(something => {})',
    },
    {
      name: 'upstream: getErrors().map(error => responseTo(error))',
      code: 'getErrors().map(error => responseTo(error))',
    },
    {
      name: 'upstream: errors.filter(err => err.status === 402)',
      code: 'errors.filter(err => err.status === 402)',
    },
    {
      name: 'upstream: errors.some(err => err.message.includes("Yo"))',
      code: 'errors.some(err => err.message.includes("Yo"))',
    },
    {
      name: 'upstream: errors.every(err => err.status === 402)',
      code: 'errors.every(err => err.status === 402)',
    },
    {
      name: 'upstream: errors.filter(err => console.log(err))',
      code: 'errors.filter(err => console.log(err))',
    },
    {
      name: 'upstream: const error = errors.find(err => err.stack.includes("file.js',
      code: 'const error = errors.find(err => err.stack.includes("file.js"))',
    },
    {
      name: 'upstream: this.myErrors.forEach(function(error) { log(error); })',
      code: 'this.myErrors.forEach(function(error) { log(error); })',
    },
    {
      name: 'upstream: find(errors, function(err) { return err.type === "CoolError"',
      code: 'find(errors, function(err) { return  err.type === "CoolError" })',
    },
    {
      name: 'upstream: map(errors, function(error) { return err.type === "CoolError',
      code: 'map(errors, function(error) { return  err.type === "CoolError" })',
    },
    {
      name: 'upstream: _.find(errors, function(error) { return err.type === "CoolEr',
      code: '_.find(errors, function(error) { return  err.type === "CoolError" })',
    },
    {
      name: 'upstream: _.map(errors, function(err) { return err.type === "CoolError',
      code: '_.map(errors, function(err) { return  err.type === "CoolError" })',
    },
  ],
  invalid: [
    {
      name: 'function declaration with a cb last param',
      code: 'function f(a, cb) {}',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'method taking a callback',
      code: 'class A { m(callback) {} }',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'member call with a callback',
      code: 'fs.readFile(path, (err, data) => {});',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'a dynamic method with an error-first callback',
      code: 'fs[m](path, function (error) {});',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'call result with an error-first callback',
      code: 'f()((err) => {});',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'array helper with the wrong argument count',
      code: 'xs.map(a, (err) => err.ok);',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'lodash with three arguments',
      code: '_.map(a, b, (err) => err.ok);',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'await elsewhere does not cover this call',
      code: 'async function g() { await a; run((err) => {}); }',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'callback inside a then handler is still a callback',
      code: 'p.then(() => fs.stat(f, (err) => {}));',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'array helper named like a method on a non-lodash object',
      code: 'a.map(xs, (err) => err.ok);',
      errors: [{ messageId: 'preferAwait' }],
    },
    // Cases from eslint-plugin-promise's own tests (no options).
    {
      name: 'upstream: heart(function(err) {})',
      code: 'heart(function(err) {})',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'upstream: heart(err => {})',
      code: 'heart(err => {})',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'upstream: heart("ball", function(err) {})',
      code: 'heart("ball", function(err) {})',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'upstream: function getData(id, callback) {}',
      code: 'function getData(id, callback) {}',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'upstream: const getData = (cb) => {}',
      code: 'const getData = (cb) => {}',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'upstream: var x = function (x, cb) {}',
      code: 'var x = function (x, cb) {}',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'upstream: cb()',
      code: 'cb()',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'upstream: callback()',
      code: 'callback()',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'upstream: heart(error => {})',
      code: 'heart(error => {})',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'upstream: async.map(files, fs.stat, function(err, results) { if (err) ',
      code: 'async.map(files, fs.stat, function(err, results) { if (err) throw err; });',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'upstream: _.map(files, fs.stat, function(err, results) { if (err) thro',
      code: '_.map(files, fs.stat, function(err, results) { if (err) throw err; });',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'upstream: map(files, fs.stat, function(err, results) { if (err) throw ',
      code: 'map(files, fs.stat, function(err, results) { if (err) throw err; });',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'upstream: map(function(err, results) { if (err) throw err; });',
      code: 'map(function(err, results) { if (err) throw err; });',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'upstream: customMap(errors, (err) => err.message)',
      code: 'customMap(errors, (err) => err.message)',
      errors: [{ messageId: 'preferAwait' }],
    },
  ],
});
