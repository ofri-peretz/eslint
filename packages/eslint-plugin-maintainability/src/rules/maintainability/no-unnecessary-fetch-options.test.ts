/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnnecessaryFetchOptions } from '../../rules/maintainability/no-unnecessary-fetch-options';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
    globals: { fetch: 'readonly' },
  },
});

const option = [{ messageId: 'defaultOption' as const }];

ruleTester.run('no-unnecessary-fetch-options', noUnnecessaryFetchOptions, {
  valid: [
    {
      name: 'options that differ from the default',
      code: "fetch('/a', { method: 'POST' });",
    },
    {
      name: 'a default-valued option that is not a default',
      code: "fetch('/a', { method: 'get' });",
    },
    { name: 'a non-default option', code: "fetch('/a', { body: 'x' });" },
    {
      name: 'a value that is not a literal',
      code: "fetch('/a', { method: m });",
    },
    {
      name: 'a request object is not checked',
      code: "fetch(req, { method: 'GET' });",
    },
    {
      name: 'a request constructed in place',
      code: "fetch(new Request('/a'), { method: 'GET' });",
    },
    {
      name: 'a URL from a member constructor',
      code: "fetch(new a.URL('/a'), { method: 'GET' });",
    },
    { name: 'a numeric first argument', code: "fetch(1, { method: 'GET' });" },
    {
      name: 'a variable as the first argument',
      code: "fetch(u, { method: 'GET' });",
    },
    { name: 'an options variable', code: "fetch('/a', init);" },
    { name: 'a single argument', code: "fetch('/a');" },
    { name: 'three arguments', code: "fetch('/a', {}, 1);" },
    { name: 'a call to another function', code: "g('/a', { method: 'GET' });" },
    { name: 'a member call', code: "x.fetch('/a', { method: 'GET' });" },
    {
      name: 'a spread may carry the option',
      code: "fetch('/a', { ...o, method: 'GET' });",
    },
    {
      name: 'a duplicated key is not reported',
      code: "fetch('/a', { method: 'GET', method: 'GET' });",
    },
    {
      name: 'a dynamic computed key is not checked',
      code: "fetch('/a', { [key]: 'GET' });",
    },
    {
      name: 'a numeric key is not checked',
      code: "fetch('/a', { 1: 'GET' });",
    },
    {
      name: 'a fetch shadowed by a parameter',
      code: "function f(fetch) { fetch('/a', { method: 'GET' }); }",
    },
    {
      name: 'a fetch shadowed by a module declaration',
      code: "const fetch = 1; fetch('/a', {});",
    },
    {
      name: 'a fetch declared in an enclosing scope',
      code: "function g(fetch) { function f() { fetch('/a', {}); } }",
    },
    {
      name: 'a fetch declared at module level, called in a function',
      code: "const fetch = 1; function f() { fetch('/a', {}); }",
    },
    {
      name: 'a URL call without new is not a URL object',
      code: "fetch(URL('/a'), { method: 'GET' });",
    },
    { name: 'a null first argument', code: "fetch(null, { method: 'GET' });" },
    {
      name: 'a boolean first argument',
      code: "fetch(true, { method: 'GET' });",
    },
    { name: 'a regex first argument', code: "fetch(/a/, { method: 'GET' });" },
    {
      name: 'a constructor that is not URL',
      code: "fetch(new Foo('/a'), { method: 'GET' });",
    },
    {
      name: 'a call as the first argument',
      code: "fetch(f(), { method: 'GET' });",
    },
    {
      name: 'a computed identifier key is not the named option',
      code: "fetch('/a', { [method]: 'GET' });",
    },
    {
      name: 'an unknown option with a default-like value',
      code: "fetch('/a', { foo: 'GET' });",
    },
    {
      name: 'a template literal value is not a literal',
      code: "fetch('/a', { method: `GET` });",
    },
    {
      name: 'a duplicated key with different values',
      code: "fetch('/a', { method: 'GET', mode: 'x', method: 'POST' });",
    },
    { name: 'a spread alone', code: "fetch('/a', { ...o });" },
    {
      name: 'a spread after a default',
      code: "fetch('/a', { method: 'GET', ...o });",
    },
    {
      name: 'a method shorthand is not a literal',
      code: "fetch('/a', { method() {} });",
    },
    {
      name: 'a numeric value for a string default',
      code: "fetch('/a', { integrity: 0 });",
    },
    { name: 'a null value', code: "fetch('/a', { referrer: null });" },
    { name: 'a keepalive of true', code: "fetch('/a', { keepalive: true });" },
    {
      name: 'a global function declaration is not the global fetch',
      code: "function fetch() {} fetch('/a', {});",
      languageOptions: { sourceType: 'script' },
    },
    {
      name: 'a global var declaration is not the global fetch',
      code: "var fetch = f; fetch('/a', { method: 'GET' });",
      languageOptions: { sourceType: 'script' },
    },
  ],
  invalid: [
    {
      name: 'a default option written with a string-literal computed key',
      code: "fetch('/a', { ['method']: 'GET', headers: h });",
      errors: [{ messageId: 'defaultOption' }],
    },
    {
      name: 'empty options',
      code: "fetch('/a', {});",
      errors: [
        { messageId: 'emptyOptions', line: 1, column: 13, endColumn: 15 },
      ],
    },
    {
      name: 'empty options inside a function',
      code: "function f() { fetch('/a', {}); }",
      errors: [{ messageId: 'emptyOptions' }],
    },
    {
      name: 'empty options on a template URL',
      code: 'fetch(`/a`, {});',
      errors: [{ messageId: 'emptyOptions' }],
    },
    {
      name: 'the report names the option and spans the property',
      code: "fetch('/a', { method: 'GET' });",
      errors: [
        {
          messageId: 'defaultOption',
          data: { property: 'method' },
          line: 1,
          column: 15,
          endColumn: 28,
        },
      ],
    },
    {
      name: 'the report names a string-literal key',
      code: "fetch('/a', { 'mode': 'cors' });",
      errors: [{ messageId: 'defaultOption', data: { property: 'mode' } }],
    },
    {
      name: 'a non-default duplicate pair is not hiding a default',
      code: "fetch('/a', { method: 'GET', mode: 'cors', body: 1 });",
      errors: [option[0], option[0]],
    },
    {
      name: 'a new URL with a default option',
      code: "fetch(new URL('/a'), { cache: 'default' });",
      errors: option,
    },
    {
      name: 'a template URL with empty-valued defaults',
      code: "fetch(`/a`, { integrity: '', referrerPolicy: '' });",
      errors: [option[0], option[0]],
    },
    {
      name: 'the default method',
      code: "fetch('/a', { method: 'GET' });",
      errors: option,
    },
    {
      name: 'a default among other options',
      code: "fetch('/a', { method: 'GET', body: 'x' });",
      errors: option,
    },
    {
      name: 'default credentials',
      code: "fetch('/a', { credentials: 'same-origin' });",
      errors: option,
    },
    {
      name: 'default mode',
      code: "fetch('/a', { mode: 'cors' });",
      errors: option,
    },
    {
      name: 'default keepalive',
      code: "fetch('/a', { keepalive: false });",
      errors: option,
    },
    {
      name: 'default cache',
      code: "fetch('/a', { cache: 'default' });",
      errors: option,
    },
    {
      name: 'default redirect',
      code: "fetch('/a', { redirect: 'follow' });",
      errors: option,
    },
    {
      name: 'default referrer',
      code: "fetch('/a', { referrer: 'about:client' });",
      errors: option,
    },
    {
      name: 'default referrerPolicy',
      code: "fetch('/a', { referrerPolicy: '' });",
      errors: option,
    },
    {
      name: 'default integrity',
      code: "fetch('/a', { integrity: '' });",
      errors: option,
    },
    {
      name: 'a string-literal key',
      code: "fetch('/a', { 'method': 'GET' });",
      errors: option,
    },
    {
      name: 'a template URL',
      code: 'fetch(`/a/${id}`, { method: "GET" });',
      errors: option,
    },
    {
      name: 'a new URL',
      code: "fetch(new URL('/a', base), { method: 'GET' });",
      errors: option,
    },
    {
      name: 'fetch undeclared anywhere',
      code: "fetch('/a', { method: 'GET' });",
      languageOptions: { globals: {} },
      errors: option,
    },
    {
      name: 'two defaults each report',
      code: "fetch('/a', { method: 'GET', mode: 'cors' });",
      errors: [option[0], option[0]],
    },
  ],
});
