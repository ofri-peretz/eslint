/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnnecessaryArrayFlatDepth } from '../../rules/maintainability/no-unnecessary-array-flat-depth';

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

ruleTester.run('no-unnecessary-array-flat-depth', noUnnecessaryArrayFlatDepth, {
  valid: [
    { name: 'flat with no argument', code: 'a.flat();' },
    { name: 'flat with depth 2', code: 'a.flat(2);' },
    { name: 'flat with Infinity', code: 'a.flat(Infinity);' },
    { name: 'flat with a variable depth', code: 'a.flat(n);' },
    { name: 'flat with a string 1', code: "a.flat('1');" },
    { name: 'flat with two arguments', code: 'a.flat(1, 2);' },
    { name: 'flat with a spread argument', code: 'a.flat(...args);' },
    { name: 'a different method with 1', code: 'a.map(1);' },
    { name: 'a computed property name', code: 'a[flat](1);' },
    { name: 'an optional member call', code: 'a?.flat(1);' },
    { name: 'an optional call', code: 'a.flat?.(1);' },
    { name: 'a private member named flat', code: 'this.#flat(1);' },
    { name: 'a plain function call', code: 'flat(1);' },
  ],
  invalid: [
    {
      name: 'flat reached through a string subscript',
      code: "a['flat'](1);",
      errors: [{ messageId: 'unnecessaryFlatDepth' }],
    },
    {
      name: 'flat with depth 1',
      code: 'a.flat(1);',
      errors: [{ messageId: 'unnecessaryFlatDepth' }],
    },
    {
      name: 'flat with depth 1 on a chain',
      code: 'const x = rows.map(f).flat(1);',
      errors: [{ messageId: 'unnecessaryFlatDepth' }],
    },
    {
      name: 'flat with a decimal spelling of 1',
      code: 'a.flat(1.0);',
      errors: [{ messageId: 'unnecessaryFlatDepth' }],
    },
  ],
});
