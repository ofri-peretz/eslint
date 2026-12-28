/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noInvalidResponseOptions } from './no-invalid-response-options';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-invalid-response-options', noInvalidResponseOptions, {
  valid: [
    {
      name: 'allows: new globalThis.Response(null, {status: 101});',
      code: 'new globalThis.Response(null, {status: 101});',
    },
    {
      name: 'allows: Response?.redirect(url, 200);',
      code: 'Response?.redirect(url, 200);',
    },
    {
      name: "allows: new Response('x', {status: 200});",
      code: "new Response('x', {status: 200});",
    },
    {
      name: 'allows: new Response(null, {status: 204});',
      code: 'new Response(null, {status: 204});',
    },
    {
      name: 'allows: new Response(undefined, {status: 304});',
      code: 'new Response(undefined, {status: 304});',
    },
    {
      name: 'allows: new Response(body, {status: 204});',
      code: 'new Response(body, {status: 204});',
    },
    {
      name: "allows: new Response('x', options);",
      code: "new Response('x', options);",
    },
    { name: "allows: new Response('x');", code: "new Response('x');" },
    {
      name: "allows: new Response('x', {status: code});",
      code: "new Response('x', {status: code});",
    },
    { name: 'allows: new Response(...args);', code: 'new Response(...args);' },
    {
      name: "allows: new Response('x', {get status() { return 1; }});",
      code: "new Response('x', {get status() { return 1; }});",
    },
    {
      name: 'allows: Response.json(data, {status: 201});',
      code: 'Response.json(data, {status: 201});',
    },
    {
      name: 'allows: Response.redirect(url, 301);',
      code: 'Response.redirect(url, 301);',
    },
    {
      name: 'allows: Response.redirect(url);',
      code: 'Response.redirect(url);',
    },
    {
      name: 'allows: Response.redirect(url, code);',
      code: 'Response.redirect(url, code);',
    },
    { name: 'allows: Response.error(a, b);', code: 'Response.error(a, b);' },
    {
      name: 'allows: Other.json(d, {status: 0});',
      code: 'Other.json(d, {status: 0});',
    },
    { name: 'allows: json(d, {status: 0});', code: 'json(d, {status: 0});' },
    {
      name: "allows: const Response = R; new Response('x', {status: 1});",
      code: "const Response = R; new Response('x', {status: 1});",
    },
    {
      name: "allows: new Response('x', {status: void 0});",
      code: "new Response('x', {status: void 0});",
    },
    {
      name: 'allows: Response.redirect(url, undefined);',
      code: 'Response.redirect(url, undefined);',
    },
  ],
  invalid: [
    {
      name: "reports: const body = ''; new Response(body, {status: 204});",
      code: "const body = ''; new Response(body, {status: 204});",
      errors: [{ messageId: 'body' }],
    },
    {
      name: "reports: const key = 'status'; new Response('', {[key]: 204});",
      code: "const key = 'status'; new Response('', {[key]: 204});",
      errors: [{ messageId: 'body' }],
    },
    {
      name: 'reports: const status = 200; Response.redirect(url, status);',
      code: 'const status = 200; Response.redirect(url, status);',
      errors: [{ messageId: 'redirect' }],
    },
    {
      name: "reports: new Response('x', {status: 600});",
      code: "new Response('x', {status: 600});",
      errors: [{ messageId: 'status' }],
    },
    {
      name: "reports: new Response('x', {status: 'abc'});",
      code: "new Response('x', {status: 'abc'});",
      errors: [{ messageId: 'status' }],
    },
    {
      name: "reports: new Response('x', {status: 204});",
      code: "new Response('x', {status: 204});",
      errors: [{ messageId: 'body' }],
    },
    {
      name: 'reports: new Response({}, {status: 205});',
      code: 'new Response({}, {status: 205});',
      errors: [{ messageId: 'body' }],
    },
    {
      name: 'reports: Response.json(data, {status: 204});',
      code: 'Response.json(data, {status: 204});',
      errors: [{ messageId: 'body' }],
    },
    {
      name: "reports: Response['redirect'](url, 200);",
      code: "Response['redirect'](url, 200);",
      errors: [{ messageId: 'redirect' }],
    },
  ],
});

ruleTester.run(
  'no-invalid-response-options (edges)',
  noInvalidResponseOptions,
  {
    valid: [],
    invalid: [
      {
        name: 'follows a const bound to a global constant',
        code: "const status = Infinity; new Response('', { status });",
        errors: [{ messageId: 'status' }],
      },
    ],
  },
);
