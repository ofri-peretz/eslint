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
import { noUnguardedUriDecode } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-unguarded-uri-decode requestNames', noUnguardedUriDecode, {
  valid: [
    {
      name: 'an unlisted parameter name is not request input by default',
      code: 'function f(r) { return decodeURIComponent(r.url); }',
    },
    {
      name: 'a replaced list no longer matches a default name',
      code: 'function f(req) { return decodeURIComponent(req.url); }',
      options: [{ requestNames: ['r'] }],
    },
  ],
  invalid: [
    {
      name: 'a project name for the request is matched once listed',
      code: 'function f(r) { return decodeURIComponent(r.url); }',
      options: [{ requestNames: ['r'] }],
      errors: [{ messageId: 'unguardedDecode' }],
    },
    {
      name: 'a request getter on the listed name is input',
      code: "function f(r) { return decodeURIComponent(r.get('x-path')); }",
      options: [{ requestNames: ['r'] }],
      errors: [{ messageId: 'unguardedDecode' }],
    },
    {
      name: 'a listed Koa context reaches its request',
      code: 'function f(c) { return decodeURIComponent(c.request.url); }',
      options: [{ requestNames: ['c'] }],
      errors: [{ messageId: 'unguardedDecode' }],
    },
  ],
});
