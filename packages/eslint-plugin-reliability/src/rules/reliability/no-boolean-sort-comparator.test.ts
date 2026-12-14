/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noBooleanSortComparator } from './no-boolean-sort-comparator';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-boolean-sort-comparator', noBooleanSortComparator, {
  valid: [
    { name: 'numeric comparator', code: 'items.sort((a, b) => a - b);' },
    {
      name: 'localeCompare',
      code: 'items.toSorted((a, b) => a.name.localeCompare(b.name));',
    },
    {
      name: 'ternary to numbers',
      code: 'rows.sort((a, b) => (a.on === b.on ? 0 : a.on ? -1 : 1));',
    },
    { name: 'no comparator', code: 'items.sort();' },
    {
      name: 'object receiver',
      code: 'const o = { sort(f) {} }; o.sort((a, b) => a > b);',
    },
    {
      name: 'Set receiver',
      code: 'const s = new Set(); s.sort((a, b) => a > b);',
    },
    {
      name: 'typed parameter',
      code: 'function f(set: Set<number>) { set.sort((a, b) => a > b); }',
    },
    {
      name: 'several returns',
      code: 'items.sort((a, b) => { if (a) return true; return 1; });',
    },
    { name: 'async comparator', code: 'items.sort(async (a, b) => a > b);' },
    {
      name: 'shadowed global',
      code: 'const isNaN = (a, b) => 0; items.sort(isNaN);',
    },
    { name: 'spread argument', code: 'items.sort(...args);' },
    { name: 'nullish coalescing', code: 'items.sort((a, b) => a.x ?? b.x);' },
    { name: 'other call', code: 'items.sort((a, b) => cmp(a, b));' },
    { name: 'empty block', code: 'items.sort((a, b) => {});' },
    { name: 'bare return', code: 'items.sort((a, b) => { return; });' },
    {
      name: 'generator',
      code: 'items.sort(function* (a, b) { yield a > b; });',
    },
    { name: 'non-boolean static', code: 'items.sort(Number.parseFloat);' },
    { name: 'computed static', code: 'items.sort(Number[key]);' },
    {
      name: 'non-global object',
      code: 'const Number = {}; items.sort(Number.isNaN);',
    },
    { name: 'other expression', code: 'items.sort(cmps[0]);' },
    { name: 'unknown global', code: 'items.sort(compare);' },
    {
      name: 'reassigned binding',
      code: 'let gt = (a, b) => a > b; gt = sub; items.sort(gt);',
    },
    {
      name: 'parameter comparator',
      code: 'function f(gt) { items.sort(gt); }',
    },
    { name: 'class comparator', code: 'class Gt {} items.sort(Gt);' },
    {
      name: 'alias not a function',
      code: 'type C = number; items.sort(compare as C);',
    },
    { name: 'alias declared elsewhere', code: 'items.sort(compare as Cmp);' },
    {
      name: 'function type returning number',
      code: 'items.sort(compare as (a: number, b: number) => number);',
    },
    {
      name: 'typed but not boolean',
      code: 'const c: (a: number, b: number) => number = f; items.sort(c);',
    },
    {
      name: 'destructured binding',
      code: 'const { gt } = lib; items.sort(gt);',
    },
    { name: 'returns a parameter', code: 'items.sort((a, b) => a);' },
    {
      name: 'imported comparator',
      code: 'import gt from "./gt"; items.sort(gt);',
    },
    { name: 'comparator from a call', code: 'xs.sort(makeComparator());' },
  ],
  invalid: [
    {
      name: 'greater-than',
      code: 'items.sort((a, b) => a > b);',
      errors: [{ messageId: 'booleanComparator' }],
    },
    {
      name: 'function expression',
      code: 'items.toSorted(function (a, b) { return a.name < b.name; });',
      errors: [{ messageId: 'booleanComparator' }],
    },
    {
      name: 'boolean static',
      code: 'values.sort(Number.isNaN);',
      errors: [{ messageId: 'booleanComparator' }],
    },
    {
      name: 'named arrow',
      code: 'const byFlag = (a, b) => a.on > b.on; rows.sort(byFlag);',
      errors: [{ messageId: 'booleanComparator' }],
    },
    {
      name: 'function declaration',
      code: 'function gt(a, b) { return a > b; } rows.sort(gt);',
      errors: [{ messageId: 'booleanComparator' }],
    },
    {
      name: 'boolean return type',
      code: 'rows.sort((a: number, b: number): boolean => check(a, b));',
      errors: [{ messageId: 'booleanComparator' }],
    },
    {
      name: 'cast to a boolean function',
      code: 'rows.sort(compare as (a: number, b: number) => boolean);',
      errors: [{ messageId: 'booleanComparator' }],
    },
    {
      name: 'typed array',
      code: 'function f(array: Int8Array) { array.sort((a, b) => a > b); }',
      errors: [{ messageId: 'booleanComparator' }],
    },
    {
      name: 'computed name',
      code: 'items["sort"]((a, b) => a > b);',
      errors: [{ messageId: 'booleanComparator' }],
    },
    {
      name: 'logical and of comparisons',
      code: 'items.sort((a, b) => a > 0 && b > 0);',
      errors: [{ messageId: 'booleanComparator' }],
    },
    {
      name: 'conditional of booleans',
      code: 'items.sort((a, b) => (a ? a > b : false));',
      errors: [{ messageId: 'booleanComparator' }],
    },
    {
      name: 'Boolean call',
      code: 'items.sort((a, b) => Boolean(a - b));',
      errors: [{ messageId: 'booleanComparator' }],
    },
    {
      name: 'negation',
      code: 'items.sort((a, b) => !a);',
      errors: [{ messageId: 'booleanComparator' }],
    },
    {
      name: 'block with one return',
      code: 'items.sort((a, b) => { return a > b; });',
      errors: [{ messageId: 'booleanComparator' }],
    },
    {
      name: 'boolean global',
      code: 'items.sort(isFinite);',
      errors: [{ messageId: 'booleanComparator' }],
    },
    {
      name: 'typed const',
      code: 'const c: (a: number, b: number) => boolean = f; items.sort(c);',
      errors: [{ messageId: 'booleanComparator' }],
    },
    {
      name: 'alias cast',
      code: 'type Cmp = (a: number, b: number) => boolean; items.sort(compare as Cmp);',
      errors: [{ messageId: 'booleanComparator' }],
    },
    {
      name: 'exported alias cast',
      code: 'export type Cmp = (a: number, b: number) => boolean; items.sort(compare as Cmp);',
      errors: [{ messageId: 'booleanComparator' }],
    },
    {
      name: 'const holding a boolean static',
      code: 'const nan = Number.isNaN; items.sort(nan);',
      errors: [{ messageId: 'booleanComparator' }],
    },
    {
      name: 'member receiver',
      code: 'a.b.sort((x, y) => x > y);',
      errors: [{ messageId: 'booleanComparator' }],
    },
    {
      name: 'non-null cast',
      code: 'items.sort((compare as (a: number, b: number) => boolean)!);',
      errors: [{ messageId: 'booleanComparator' }],
    },
  ],
});
