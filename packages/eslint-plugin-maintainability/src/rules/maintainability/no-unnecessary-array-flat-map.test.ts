/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnnecessaryArrayFlatMap } from '../../rules/maintainability/no-unnecessary-array-flat-map';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

ruleTester.run('no-unnecessary-array-flat-map', noUnnecessaryArrayFlatMap, {
  valid: [
    { name: 'a dynamic subscript call', code: 'a[method]((x) => [x]);' },
    { name: 'a map call', code: 'a.map((x) => [x]);' },
    {
      name: 'a flatMap with a block body',
      code: 'a.flatMap((x) => { return [x]; });',
    },
    {
      name: 'a flatMap that returns the array itself',
      code: 'a.flatMap((x) => x);',
    },
    { name: 'a flatMap with two items', code: 'a.flatMap((x) => [x, x]);' },
    { name: 'a flatMap with no items', code: 'a.flatMap((x) => []);' },
    { name: 'a flatMap with a spread item', code: 'a.flatMap((x) => [...x]);' },
    { name: 'a flatMap with a hole', code: 'a.flatMap((x) => [,]);' },
    { name: 'a flatMap with a function argument', code: 'a.flatMap(fn);' },
    {
      name: 'a flatMap with a function expression',
      code: 'a.flatMap(function (x) { return [x]; });',
    },
    { name: 'an async arrow', code: 'a.flatMap(async (x) => [x]);' },
    {
      name: 'an arrow with two parameters',
      code: 'a.flatMap((x, i) => [x, i]);',
    },
    {
      name: 'an arrow with a default parameter',
      code: 'a.flatMap((x = 1) => [x]);',
    },
    {
      name: 'an arrow with a destructured parameter',
      code: 'a.flatMap(({ x }) => [x]);',
    },
    { name: 'an arrow with no parameter', code: 'a.flatMap(() => [1]);' },
    {
      name: 'a flatMap with a this argument',
      code: 'a.flatMap((x) => [x], self);',
    },
    { name: 'a flatMap with no argument', code: 'a.flatMap();' },
    {
      name: 'a flatMap on an optional member',
      code: 'a?.flatMap((x) => [x]);',
    },
    {
      name: 'a flatMap that is an optional call',
      code: 'a.flatMap?.((x) => [x]);',
    },
    {
      name: 'a private member named flatMap',
      code: 'this.#flatMap((x) => [x]);',
    },
    { name: 'a plain function named flatMap', code: 'flatMap((x) => [x]);' },
  ],
  invalid: [
    {
      name: 'flatMap reached through a string subscript',
      code: "a['flatMap']((x) => [x]);",
      errors: [{ messageId: 'unnecessaryFlatMap' }],
    },
    {
      name: 'a callback that returns a one-item array',
      code: 'a.flatMap((x) => [x]);',
      errors: [{ messageId: 'unnecessaryFlatMap' }],
    },
    {
      name: 'a one-item array of a derived value',
      code: 'rows.flatMap((row) => [row.id]);',
      errors: [{ messageId: 'unnecessaryFlatMap' }],
    },
    {
      name: 'a parenthesised arrow body',
      code: 'a.flatMap((x) => ([x * 2]));',
      errors: [{ messageId: 'unnecessaryFlatMap' }],
    },
  ],
});
