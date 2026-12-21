/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noIntermediateArrayInForOf } from '../../rules/maintainability/no-intermediate-array-in-for-of';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-intermediate-array-in-for-of', noIntermediateArrayInForOf, {
  valid: [
    { name: 'plain array', code: 'for (const x of xs) f(x);' },
    { name: 'other method', code: 'for (const x of xs.slice(1)) f(x);' },
    { name: 'map with no callback', code: 'for (const x of xs.map()) f(x);' },
    {
      name: 'lazy iterator helper after values()',
      code: 'for (const x of set.values().map(f)) g(x);',
    },
    { name: 'dynamic method', code: 'for (const x of xs[k](f)) g(x);' },
    { name: 'optional call', code: 'for (const x of xs?.map(f) ?? []) g(x);' },
  ],
  invalid: [
    {
      name: 'string-literal method',
      code: 'for (const x of xs["map"](f)) g(x);',
      errors: [
        {
          messageId: 'intermediateArray',
          data: { method: 'map', loop: 'for…of' },
        },
      ],
    },
    {
      name: 'map',
      code: 'for (const x of xs.map(f)) g(x);',
      errors: [
        {
          messageId: 'intermediateArray',
          data: { method: 'map', loop: 'for…of' },
          column: 20,
        },
      ],
    },
    {
      name: 'filter',
      code: 'for (const x of xs.filter(Boolean)) g(x);',
      errors: [
        {
          messageId: 'intermediateArray',
          data: { method: 'filter', loop: 'for…of' },
        },
      ],
    },
    {
      name: 'for await',
      code: 'async function f() { for await (const x of xs.map(g)) h(x); }',
      errors: [
        {
          messageId: 'intermediateArray',
          data: { method: 'map', loop: 'for await…of' },
        },
      ],
    },
    {
      name: 'Object.values builds an array',
      code: 'for (const x of Object.values(o).map(f)) g(x);',
      errors: [{ messageId: 'intermediateArray' }],
    },
    {
      name: 'through a TS assertion',
      code: 'for (const x of (xs.map(f) as number[])) g(x);',
      errors: [{ messageId: 'intermediateArray' }],
    },
  ],
});
