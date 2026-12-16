/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noPromiseInCallback } from './no-promise-in-callback';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-promise-in-callback', noPromiseInCallback, {
  valid: [
    { name: 'no params', code: 'a(function () { b.then(c); });' },
    {
      name: 'first param is not an error',
      code: 'a(function (data, err) { b.then(c); });',
    },
    {
      name: 'destructured first param',
      code: 'a(function ({ err }) { b.then(c); });',
    },
    { name: 'not a promise call', code: 'a(function (err) { b.map(c); });' },
    { name: 'plain call', code: 'a(function (err) { log(err); });' },
    { name: 'dynamic member call', code: 'a(function (err) { b[m](c); });' },
    {
      name: 'static that is not a promise method',
      code: 'a(function (err) { Promise.withResolvers(); });',
    },
    {
      name: 'static on another object',
      code: 'a(function (err) { Other.all(); });',
    },
    {
      name: 'returned chain',
      code: 'a(function (err) { return b.then(c).catch(d); });',
    },
    {
      name: 'returned Promise.all',
      code: 'function f(err) { return Promise.all(xs); }',
    },
    { name: 'outside any callback', code: 'b.then(c).catch(d);' },
    {
      name: 'inside a then handler named err',
      code: 'p.then(function (err) { q.then(c); });',
    },
    {
      name: 'inside a catch handler named err',
      code: 'p.catch((err) => { q.finally(c); });',
    },
    {
      name: 'a handler declared in a finally call is not a then handler',
      code: 'p.finally(function () { q.then(c); });',
    },
    // Cases from eslint-plugin-promise's own tests (no options).
    {
      name: 'upstream: go(function() { return Promise.resolve(4) })',
      code: 'go(function() { return Promise.resolve(4) })',
    },
    {
      name: 'upstream: go(function() { return a.then(b) })',
      code: 'go(function() { return a.then(b) })',
    },
    {
      name: 'upstream: go(function() { b.catch(c) })',
      code: 'go(function() { b.catch(c) })',
    },
    {
      name: 'upstream: go(function() { b.then(c, d) })',
      code: 'go(function() { b.then(c, d) })',
    },
    {
      name: 'upstream: go(() => Promise.resolve(4))',
      code: 'go(() => Promise.resolve(4))',
    },
    {
      name: 'upstream: go((errrr) => a.then(b))',
      code: 'go((errrr) => a.then(b))',
    },
    {
      name: 'upstream: go((helpers) => { b.catch(c) })',
      code: 'go((helpers) => { b.catch(c) })',
    },
    {
      name: 'upstream: go((e) => { b.then(c, d) })',
      code: 'go((e) => { b.then(c, d) })',
    },
    {
      name: 'upstream: a.catch((err) => { b.then(c, d) })',
      code: 'a.catch((err) => { b.then(c, d) })',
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
      name: 'upstream: a(function(err) { return doThing().then(a) })',
      code: 'a(function(err) { return doThing().then(a) })',
    },
  ],
  invalid: [
    {
      name: 'a chain is reported once',
      code: 'a(function (err) { b.then(c).catch(d).finally(e); });',
      errors: [{ messageId: 'promiseInCallback' }],
    },
    {
      name: 'Promise.race and resolve',
      code: 'a(function (err) { Promise.race(xs); Promise.resolve(1); });',
      errors: [
        { messageId: 'promiseInCallback' },
        { messageId: 'promiseInCallback' },
      ],
    },
    {
      name: 'Promise.reject',
      code: 'function f(error) { Promise.reject(error); }',
      errors: [{ messageId: 'promiseInCallback' }],
    },
    {
      name: 'a chain used as a value expression',
      code: 'a(function (err) { const q = b.then(c); });',
      errors: [{ messageId: 'promiseInCallback' }],
    },
    {
      name: 'property read of a chain',
      code: 'a(function (err) { const n = b.then(c).length; });',
      errors: [{ messageId: 'promiseInCallback' }],
    },
    {
      name: 'optional chain',
      code: 'a(function (err) { b?.then(c); });',
      errors: [{ messageId: 'promiseInCallback' }],
    },
    {
      name: 'computed then',
      code: "a(function (err) { b['catch'](c); });",
      errors: [{ messageId: 'promiseInCallback' }],
    },
    {
      name: 'nested handler inside a callback',
      code: 'a(function (err) { b(function () { c.then(d); }); });',
      errors: [{ messageId: 'promiseInCallback' }],
    },
    {
      name: 'callback passed to a dynamic method',
      code: 'p[m](function (err) { q.then(c); });',
      errors: [{ messageId: 'promiseInCallback' }],
    },
    // Cases from eslint-plugin-promise's own tests (no options).
    {
      name: 'upstream: a(function(err) { doThing().then(a) })',
      code: 'a(function(err) { doThing().then(a) })',
      errors: [{ messageId: 'promiseInCallback' }],
    },
    {
      name: 'upstream: a(function(error, zup, supa) { doThing().then(a) })',
      code: 'a(function(error, zup, supa) { doThing().then(a) })',
      errors: [{ messageId: 'promiseInCallback' }],
    },
    {
      name: 'upstream: a(function(error) { doThing().then(a) })',
      code: 'a(function(error) { doThing().then(a) })',
      errors: [{ messageId: 'promiseInCallback' }],
    },
    {
      name: 'upstream: a((error) => { doThing().then(a) })',
      code: 'a((error) => { doThing().then(a) })',
      errors: [{ messageId: 'promiseInCallback' }],
    },
    {
      name: 'upstream: a((error) => doThing().then(a))',
      code: 'a((error) => doThing().then(a))',
      errors: [{ messageId: 'promiseInCallback' }],
    },
    {
      name: 'upstream: a((err, data) => { doThing().then(a) })',
      code: 'a((err, data) => { doThing().then(a) })',
      errors: [{ messageId: 'promiseInCallback' }],
    },
    {
      name: 'upstream: a((err, data) => doThing().then(a))',
      code: 'a((err, data) => doThing().then(a))',
      errors: [{ messageId: 'promiseInCallback' }],
    },
    {
      name: 'upstream: function x(err) { Promise.all() }',
      code: 'function x(err) { Promise.all() }',
      errors: [{ messageId: 'promiseInCallback' }],
    },
    {
      name: 'upstream: function x(err) { Promise.allSettled() }',
      code: 'function x(err) { Promise.allSettled() }',
      errors: [{ messageId: 'promiseInCallback' }],
    },
    {
      name: 'upstream: function x(err) { Promise.any() }',
      code: 'function x(err) { Promise.any() }',
      errors: [{ messageId: 'promiseInCallback' }],
    },
    {
      name: 'upstream: let x = (err) => doThingWith(err).then(a)',
      code: 'let x = (err) => doThingWith(err).then(a)',
      errors: [{ messageId: 'promiseInCallback' }],
    },
  ],
});
