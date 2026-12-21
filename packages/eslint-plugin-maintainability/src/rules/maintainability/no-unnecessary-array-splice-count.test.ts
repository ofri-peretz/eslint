/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnnecessaryArraySpliceCount } from '../../rules/maintainability/no-unnecessary-array-splice-count';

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

ruleTester.run(
  'no-unnecessary-array-splice-count',
  noUnnecessaryArraySpliceCount,
  {
    valid: [
      { name: 'splice with one argument', code: 'a.splice(1);' },
      { name: 'splice with a count of 2', code: 'a.splice(1, 2);' },
      {
        name: 'splice with three arguments',
        code: 'a.splice(1, a.length, x);',
      },
      { name: 'length of another array', code: 'a.splice(1, b.length);' },
      { name: 'length of a different property', code: 'a.splice(1, a.size);' },
      {
        name: 'a length of a non-identifier object',
        code: 'a.splice(1, b.a.length);',
      },
      {
        name: 'Number.NEGATIVE_INFINITY',
        code: 'a.splice(1, Number.NEGATIVE_INFINITY);',
      },
      {
        name: 'a POSITIVE_INFINITY on another object',
        code: 'a.splice(1, Math.POSITIVE_INFINITY);',
      },
      { name: 'a member read that is not length', code: 'a.splice(1, a.b);' },
      { name: 'a plain identifier count', code: 'a.splice(1, n);' },
      { name: 'an optional splice call', code: 'a?.splice(1, Infinity);' },
      { name: 'an optional method call', code: 'a.splice?.(1, Infinity);' },
      { name: 'a different method', code: 'a.slice(1, Infinity);' },
      {
        name: 'a private member named splice',
        code: 'this.#splice(1, Infinity);',
      },
      { name: 'a plain function named splice', code: 'splice(1, Infinity);' },
      { name: 'toSpliced with one argument', code: 'a.toSpliced(1);' },
    ],
    invalid: [
      {
        name: 'a receiver spelled with a dot and with a subscript',
        code: "this['items'].splice(0, this.items.length);",
        errors: [
          {
            messageId: 'unnecessaryCount',
            data: {
              description: "this['items'].length",
              argumentName: 'deleteCount',
            },
          },
        ],
      },
      {
        name: 'a length read through a string subscript',
        code: "a.splice(1, a['length']);",
        errors: [
          {
            messageId: 'unnecessaryCount',
            data: { description: 'a.length', argumentName: 'deleteCount' },
          },
        ],
      },
      {
        name: 'POSITIVE_INFINITY read through a string subscript',
        code: "a.splice(1, Number['POSITIVE_INFINITY']);",
        errors: [
          {
            messageId: 'unnecessaryCount',
            data: {
              description: 'Number.POSITIVE_INFINITY',
              argumentName: 'deleteCount',
            },
          },
        ],
      },
      {
        name: 'splice reached through a string subscript',
        code: "a['splice'](1, Infinity);",
        errors: [
          {
            messageId: 'unnecessaryCount',
            data: { description: 'Infinity', argumentName: 'deleteCount' },
          },
        ],
      },
      {
        name: 'splice with Infinity',
        code: 'a.splice(1, Infinity);',
        errors: [
          {
            messageId: 'unnecessaryCount',
            data: { description: 'Infinity', argumentName: 'deleteCount' },
          },
        ],
      },
      {
        name: 'splice with Number.POSITIVE_INFINITY',
        code: 'a.splice(1, Number.POSITIVE_INFINITY);',
        errors: [
          {
            messageId: 'unnecessaryCount',
            data: {
              description: 'Number.POSITIVE_INFINITY',
              argumentName: 'deleteCount',
            },
          },
        ],
      },
      {
        name: 'splice with the array length',
        code: 'a.splice(1, a.length);',
        errors: [
          {
            messageId: 'unnecessaryCount',
            data: { description: 'a.length', argumentName: 'deleteCount' },
          },
        ],
      },
      {
        name: 'splice with an optional array length',
        code: 'a.splice(1, a?.length);',
        errors: [
          {
            messageId: 'unnecessaryCount',
            data: { description: 'a?.length', argumentName: 'deleteCount' },
          },
        ],
      },
      {
        name: 'toSpliced with the array length',
        code: 'a.toSpliced(1, a.length);',
        errors: [
          {
            messageId: 'unnecessaryCount',
            data: { description: 'a.length', argumentName: 'skipCount' },
          },
        ],
      },
      {
        name: 'toSpliced with Infinity',
        code: 'a.toSpliced(1, Infinity);',
        errors: [
          {
            messageId: 'unnecessaryCount',
            data: { description: 'Infinity', argumentName: 'skipCount' },
          },
        ],
      },
      {
        name: 'splice on a member receiver',
        code: 'this.items.splice(0, this.items.length);',
        errors: [
          {
            messageId: 'unnecessaryCount',
            data: {
              description: 'this.items.length',
              argumentName: 'deleteCount',
            },
          },
        ],
      },
    ],
  },
);
