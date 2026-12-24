/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * The local names a rule reads are the project's own, so each list is an option
 * that REPLACES the default: a new name is matched and a default one is not.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noCallbackInPromise } from './no-callback-in-promise';
import { preferAwaitToCallbacks } from './prefer-await-to-callbacks';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-callback-in-promise callbackNames', noCallbackInPromise, {
  valid: [
    {
      name: 'a replaced list no longer matches a default name',
      code: 'function f(cb) { load().then(cb); load().then((d) => cb(d)); }',
      options: [{ callbackNames: ['reply'] }],
    },
    {
      name: 'a listed middleware parameter may take the error',
      code: 'app.use((req, res, forward) => { load().catch(forward); load().catch((e) => forward(e)); });',
      options: [
        { callbackNames: ['forward'], middlewareNextNames: ['forward'] },
      ],
    },
  ],
  invalid: [
    {
      name: 'a replaced middleware list no longer excuses next',
      code: 'app.use((req, res, next) => { load().catch(next); });',
      options: [{ middlewareNextNames: ['forward'] }],
      errors: [{ messageId: 'callbackInPromise' }],
    },
    {
      name: 'a project name is matched once listed',
      code: 'function f(reply) { load().then(reply); load().then((d) => reply(d)); }',
      options: [{ callbackNames: ['reply'] }],
      errors: [
        { messageId: 'callbackInPromise' },
        { messageId: 'callbackInPromise' },
      ],
    },
  ],
});

ruleTester.run('prefer-await-to-callbacks names', preferAwaitToCallbacks, {
  valid: [
    {
      name: 'a replaced callback list no longer matches a default name',
      code: 'function f(a, cb) { cb(a); }',
      options: [{ callbackNames: ['reply'] }],
    },
    {
      name: 'a replaced error list no longer matches a default name',
      code: 'read(path, (err, data) => {});',
      options: [{ errorNames: ['e'] }],
    },
  ],
  invalid: [
    {
      name: 'a project name for the callback is matched once listed',
      code: 'function f(a, reply) { reply(a); }',
      options: [{ callbackNames: ['reply'] }],
      errors: [{ messageId: 'preferAwait' }, { messageId: 'preferAwait' }],
    },
    {
      name: 'a project name for the error parameter is matched once listed',
      code: 'read(path, (e, data) => {});',
      options: [{ errorNames: ['e'] }],
      errors: [{ messageId: 'preferAwait' }],
    },
  ],
});
