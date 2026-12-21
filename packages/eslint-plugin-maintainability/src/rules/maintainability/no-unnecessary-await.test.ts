/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnnecessaryAwait } from '../../rules/maintainability/no-unnecessary-await';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-unnecessary-await', noUnnecessaryAwait, {
  valid: [
    {
      name: 'awaiting an identifier',
      code: 'async function f(p) { return await p; }',
    },
    { name: 'awaiting a call', code: 'async function f() { await g(); }' },
    { name: 'awaiting a member', code: 'async function f(o) { await o.p; }' },
    {
      name: 'awaiting a new promise',
      code: 'async function f() { await new Promise(() => {}); }',
    },
    {
      name: 'awaiting a sequence ending in a promise',
      code: 'async function f(p) { await (1, p); }',
    },
    {
      name: 'awaiting a cast identifier',
      code: 'async function f(p) { await (p as Promise<number>); }',
    },
    {
      name: 'undefined is not checked (known false negative)',
      code: 'async function f() { await undefined; }',
    },
  ],
  invalid: [
    {
      name: 'awaiting a number literal',
      code: 'async function f() { await 1; }',
      errors: [{ messageId: 'unnecessaryAwait' }],
    },
    {
      name: 'awaiting a string literal',
      code: "async function f() { await 'x'; }",
      errors: [{ messageId: 'unnecessaryAwait' }],
    },
    {
      name: 'awaiting a template literal',
      code: 'async function f() { await `x`; }',
      errors: [{ messageId: 'unnecessaryAwait' }],
    },
    {
      name: 'awaiting an array',
      code: 'async function f() { await [1]; }',
      errors: [{ messageId: 'unnecessaryAwait' }],
    },
    {
      name: 'awaiting arithmetic',
      code: 'async function f() { await (1 + 2); }',
      errors: [{ messageId: 'unnecessaryAwait' }],
    },
    {
      name: 'awaiting a negation',
      code: 'async function f(x) { await !x; }',
      errors: [{ messageId: 'unnecessaryAwait' }],
    },
    {
      name: 'awaiting an update',
      code: 'async function f(x) { await x++; }',
      errors: [{ messageId: 'unnecessaryAwait' }],
    },
    {
      name: 'awaiting an arrow function',
      code: 'async function f() { await (() => 1); }',
      errors: [{ messageId: 'unnecessaryAwait' }],
    },
    {
      name: 'awaiting a function expression',
      code: 'async function f() { await (function () {}); }',
      errors: [{ messageId: 'unnecessaryAwait' }],
    },
    {
      name: 'awaiting a class expression',
      code: 'async function f() { await (class {}); }',
      errors: [{ messageId: 'unnecessaryAwait' }],
    },
    {
      name: 'awaiting a sequence ending in a literal',
      code: 'async function f(p) { await (p, 1); }',
      errors: [{ messageId: 'unnecessaryAwait' }],
    },
    {
      name: 'awaiting a non-null literal',
      code: 'async function f() { await (null!); }',
      errors: [{ messageId: 'unnecessaryAwait' }],
    },
    {
      name: 'awaiting a satisfies literal',
      code: 'async function f() { await (1 satisfies number); }',
      errors: [{ messageId: 'unnecessaryAwait' }],
    },
    {
      name: 'awaiting a type-asserted literal',
      code: 'async function f() { await <number>1; }',
      errors: [{ messageId: 'unnecessaryAwait' }],
    },
    {
      name: 'awaiting a JSX element',
      code: 'async function f() { await <div />; }',
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      errors: [{ messageId: 'unnecessaryAwait' }],
    },
    {
      name: 'awaiting a JSX fragment',
      code: 'async function f() { await <></>; }',
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      errors: [{ messageId: 'unnecessaryAwait' }],
    },
    {
      name: 'nested awaits each report',
      code: 'async function f() { await await 1; }',
      errors: [
        { messageId: 'unnecessaryAwait' },
        { messageId: 'unnecessaryAwait' },
      ],
    },
  ],
});
