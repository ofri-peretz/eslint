/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noInvalidFetchOptions } from './no-invalid-fetch-options';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-invalid-fetch-options', noInvalidFetchOptions, {
  valid: [
    {
      name: "allows: let method = 'GET'; method = other; fetch(url, {method, body: 'x'});",
      code: "let method = 'GET'; method = other; fetch(url, {method, body: 'x'});",
    },
    {
      name: "allows: fetch(url, {method: 'POST', body});",
      code: "fetch(url, {method: 'POST', body});",
    },
    { name: 'allows: fetch(url, {});', code: 'fetch(url, {});' },
    { name: 'allows: fetch(url);', code: 'fetch(url);' },
    { name: 'allows: fetch(url, {body});', code: 'fetch(url, {body});' },
    { name: 'allows: fetch(url, options);', code: 'fetch(url, options);' },
    { name: 'allows: fetch(...args);', code: 'fetch(...args);' },
    {
      name: "allows: fetch('/a', {method: m, body});",
      code: "fetch('/a', {method: m, body});",
    },
    {
      name: "allows: fetch('/a', {...o, body});",
      code: "fetch('/a', {...o, body});",
    },
    {
      name: "allows: fetch('/a', {method: 'GET', body: null});",
      code: "fetch('/a', {method: 'GET', body: null});",
    },
    {
      name: "allows: fetch('/a', {body: void 0});",
      code: "fetch('/a', {body: void 0});",
    },
    {
      name: "allows: fetch('/a', {body: undefined});",
      code: "fetch('/a', {body: undefined});",
    },
    {
      name: "allows: fetch('/a', {method: 1, body});",
      code: "fetch('/a', {method: 1, body});",
    },
    {
      name: "allows: fetch('/a', {get method() { return 'POST'; }, body});",
      code: "fetch('/a', {get method() { return 'POST'; }, body});",
    },
    {
      name: "allows: const fetch = f; fetch('/a', {body: 'x'});",
      code: "const fetch = f; fetch('/a', {body: 'x'});",
    },
    {
      name: "allows: new Other('/a', {body: 'x'});",
      code: "new Other('/a', {body: 'x'});",
    },
    {
      name: "allows: other('/a', {body: 'x'});",
      code: "other('/a', {body: 'x'});",
    },
    {
      name: "allows: fetch(new Request(url, {method: 'POST', body}), {});",
      code: "fetch(new Request(url, {method: 'POST', body}), {});",
    },
    {
      name: "allows: fetch(new Request(url, options), {body: 'x'});",
      code: "fetch(new Request(url, options), {body: 'x'});",
    },
    {
      name: "allows: fetch(new Request(url), {body: 'x'});",
      code: "fetch(new Request(url), {body: 'x'});",
    },
  ],
  invalid: [
    {
      name: "reports: fetch(new Request('https://a.test'), {body: 'x'});",
      code: "fetch(new Request('https://a.test'), {body: 'x'});",
      errors: [{ messageId: 'bodyNotAllowed' }],
    },
    {
      name: "reports: const r = new Request(url, {method: 'HEAD'}); fetch(r, {body: 'x'});",
      code: "const r = new Request(url, {method: 'HEAD'}); fetch(r, {body: 'x'});",
      errors: [{ messageId: 'bodyNotAllowed' }],
    },
    {
      name: "reports: fetch('/a', {body: 'x'});",
      code: "fetch('/a', {body: 'x'});",
      errors: [{ messageId: 'bodyNotAllowed' }],
    },
    {
      name: 'reports: fetch(`/a/${id}`, {body: data});',
      code: 'fetch(`/a/${id}`, {body: data});',
      errors: [{ messageId: 'bodyNotAllowed' }],
    },
    {
      name: "reports: new Request(new URL(u), {body: 'x'});",
      code: "new Request(new URL(u), {body: 'x'});",
      errors: [{ messageId: 'bodyNotAllowed' }],
    },
    {
      name: "reports: fetch(url, {method: 'get', body});",
      code: "fetch(url, {method: 'get', body});",
      errors: [{ messageId: 'bodyNotAllowed' }],
    },
    {
      name: "reports: globalThis.fetch(url, {['method']: 'HEAD', 'body': 'x'});",
      code: "globalThis.fetch(url, {['method']: 'HEAD', 'body': 'x'});",
      errors: [{ messageId: 'bodyNotAllowed' }],
    },
    {
      name: "reports: fetch(new Request(url, {method: 'POST', body: 'x'}), {method: 'GET'});",
      code: "fetch(new Request(url, {method: 'POST', body: 'x'}), {method: 'GET'});",
      errors: [{ messageId: 'bodyNotAllowed' }],
    },
    {
      name: "reports: const r = new Request(url, {method: 'GET'}); fetch(r, {body: 'x'});",
      code: "const r = new Request(url, {method: 'GET'}); fetch(r, {body: 'x'});",
      errors: [{ messageId: 'bodyNotAllowed' }],
    },
  ],
});

ruleTester.run('no-invalid-fetch-options (edges)', noInvalidFetchOptions, {
  valid: [
    {
      name: 'leaves options whose prototype can hold a method',
      code: "fetch('/x', { __proto__: p, body: 'a' });",
    },
    {
      name: 'leaves a spread into new Request',
      code: "fetch(new Request(...args), { body: 'a' });",
    },
    {
      name: 'leaves an input asserted to another type',
      code: "fetch(u as Request, { body: 'a' });",
    },
    {
      name: 'leaves a concatenation of unknowns',
      code: "fetch(a + b, { body: 'a' });",
    },
  ],
  invalid: [
    {
      name: 'reads a method joined from parts',
      code: "fetch('/x', { method: 'G' + 'ET', body: 'a' });",
      errors: [{ messageId: 'bodyNotAllowed' }],
    },
    {
      name: 'knows a URL asserted to string',
      code: "fetch(u as string, { body: 'a' });",
      errors: [{ messageId: 'bodyNotAllowed' }],
    },
    {
      name: 'knows a URL that satisfies string',
      code: "fetch(u satisfies string, { body: 'a' });",
      errors: [{ messageId: 'bodyNotAllowed' }],
    },
    {
      name: 'knows a URL annotated as string',
      code: "const g = (u: string) => fetch(u, { body: 'a' });",
      errors: [{ messageId: 'bodyNotAllowed' }],
    },
    {
      name: 'follows a variable to a string assertion',
      code: "let u = v as string; fetch(u, { body: 'a' });",
      errors: [{ messageId: 'bodyNotAllowed' }],
    },
    {
      name: 'knows a concatenation ending in a string',
      code: "fetch(base + '/x', { body: 'a' });",
      errors: [{ messageId: 'bodyNotAllowed' }],
    },
    {
      name: 'knows a concatenation starting with a string',
      code: "fetch('/x/' + id, { body: 'a' });",
      errors: [{ messageId: 'bodyNotAllowed' }],
    },
    {
      name: 'reports at the method of the options when the body is inherited',
      code: "fetch(new Request('/x', { body: 'a' }), { method: 'GET' });",
      errors: [
        { messageId: 'bodyNotAllowed' },
        { messageId: 'bodyNotAllowed' },
      ],
    },
    {
      name: 'reports at the options when method and body are inherited',
      code: "fetch(new Request('/x', { method: 'GET', body: 'a' }), {});",
      errors: [
        { messageId: 'bodyNotAllowed' },
        { messageId: 'bodyNotAllowed' },
      ],
    },
  ],
});
