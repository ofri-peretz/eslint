/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noIgnoredArrayThisArgument } from './no-ignored-array-this-argument';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

const err = [{ messageId: 'ignoredThisArgument' as const }];

ruleTester.run('no-ignored-array-this-argument', noIgnoredArrayThisArgument, {
  valid: [
    {
      name: 'another Array static does not prove an array',
      code: 'Array.fromAsync(s).map((x) => x, ctx);',
    },
    {
      name: 'a property receiver is not proven without types',
      code: 'a.b.map((x) => x, ctx);',
    },
    {
      name: 'a computed method name',
      code: 'const xs = [1]; xs[m]((x) => x, thisArg);',
    },
    {
      name: 'a function expression reads thisArg',
      code: '[1, 2].map(function (x) { return this.k * x; }, ctx);',
    },
    {
      name: 'a function declaration reads thisArg',
      code: 'function f(x) { return this.k * x; } [1, 2].map(f, ctx);',
    },
    {
      name: 'no thisArg',
      code: '[1, 2].map((x) => x * 2);',
    },
    {
      name: 'a third argument is not thisArg',
      code: '[1, 2].map((x) => x, ctx, extra);',
    },
    {
      name: 'a receiver of unknown type: an observable map takes options',
      code: 'stream.map((x) => x * 2, options);',
    },
    {
      name: 'a lodash-style collection function',
      code: '_.map(list, (x) => x * 2, ctx);',
    },
    {
      name: 'a method that has no thisArg',
      code: '[1, 2].reduce((a, b) => a + b, 0);',
    },
    {
      name: 'an optional call',
      code: '[1, 2].map?.((x) => x, ctx);',
    },
    {
      name: 'an optional member',
      code: '[1, 2]?.map((x) => x, ctx);',
    },
    {
      name: 'a dynamic method name',
      code: '[1, 2][name]((x) => x, ctx);',
    },
    {
      name: 'a non-member call',
      code: 'map((x) => x, ctx);',
    },
    {
      name: 'Array.from with a function expression',
      code: 'Array.from(xs, function (x) { return this.k * x; }, ctx);',
    },
    {
      name: 'Array.from with two arguments',
      code: 'Array.from(xs, (x) => x);',
    },
    {
      name: 'a shadowed Array is not the global',
      code: 'const Array = make(); Array.from(xs, (x) => x, ctx);',
    },
    {
      name: 'another static of Array',
      code: 'Array.of(1, (x) => x, ctx);',
    },
    {
      name: 'an array literal receiver with a const non-arrow callback',
      code: 'const cb = function (x) { return this.k * x; }; [1].forEach(cb, ctx);',
    },
    {
      name: 'an annotated parameter, function callback',
      code: 'function g(list: number[]) { list.forEach(function (x) { this.add(x); }, acc); }',
    },
    {
      name: 'an Array method on a typed receiver that is not an array',
      code: 'function g(list: Set<number>) { list.forEach((x) => x, ctx); }',
    },
    {
      name: 'optional call on Array.from',
      code: 'Array.from?.(xs, (x) => x, ctx);',
    },
    {
      name: 'optional member on Array.from',
      code: 'Array?.from(xs, (x) => x, ctx);',
    },
  ],
  invalid: [
    {
      name: 'the result of Array.from is an array',
      code: 'Array.from(s).map((x) => x, ctx);',
      errors: err,
    },
    {
      name: 'the result of Array.of is an array',
      code: 'Array.of(1).forEach((x) => x, ctx);',
      errors: err,
    },
    {
      name: 'map on an array literal',
      code: '[1, 2].map((x) => x * 2, ctx);',
      errors: err,
    },
    {
      name: 'forEach on a const array',
      code: 'const list = [1, 2]; list.forEach((x) => use(x), this);',
      errors: err,
    },
    {
      name: 'a parameter annotated T[]',
      code: 'function g(list: number[]) { return list.filter((x) => x > 0, ctx); }',
      errors: err,
    },
    {
      name: 'a readonly array annotation',
      code: 'function g(list: readonly number[]) { return list.some((x) => x > 0, ctx); }',
      errors: err,
    },
    {
      name: 'an Array<T> annotation',
      code: 'function g(list: Array<number>) { return list.every((x) => x > 0, ctx); }',
      errors: err,
    },
    {
      name: 'a tuple annotation',
      code: 'function g(list: [number, number]) { return list.find((x) => x > 0, ctx); }',
      errors: err,
    },
    {
      name: 'Array.from result',
      code: 'const list = Array.from(xs); list.findIndex((x) => x > 0, ctx);',
      errors: err,
    },
    {
      name: 'a callback held in a const arrow',
      code: 'const cb = (x) => x * 2; [1, 2].flatMap(cb, ctx);',
      errors: err,
    },
    {
      name: 'a type-asserted callback',
      code: '[1, 2].findLast(((x) => x) as F, ctx);',
      errors: err,
    },
    {
      name: 'findLastIndex',
      code: '[1, 2].findLastIndex((x) => x > 1, ctx);',
      errors: err,
    },
    {
      name: 'new Array receiver',
      code: 'new Array(3).forEach((x) => x, ctx);',
      errors: err,
    },
    {
      name: 'Array.from with a mapping arrow and a thisArg',
      code: 'Array.from(xs, (x) => x * 2, ctx);',
      errors: err,
    },
    {
      name: 'Array.fromAsync with a mapping arrow and a thisArg',
      code: 'Array.fromAsync(xs, (x) => x * 2, ctx);',
      errors: err,
    },
  ],
});
