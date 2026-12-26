/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noSharedArrayMutation } from './no-shared-array-mutation';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

const err = [{ messageId: 'sharedMutation' as const }];

ruleTester.run('no-shared-array-mutation', noSharedArrayMutation, {
  valid: [
    {
      name: 'a computed call result proves no array',
      code: 'function f(o, k) { return o[k]().sort(); }',
    },
    {
      name: 'a discarded result behind a type assertion',
      code: 'function f(items: number[]) { items.sort() as number[]; }',
    },
    {
      name: 'a discarded result behind a non-null assertion',
      code: 'function f(items: number[]) { items.sort()!; }',
    },
    {
      name: 'a statement states its in-place intent',
      code: 'function f(items: number[]) { items.sort(); }',
    },
    {
      name: 'a statement behind a non-null assertion',
      code: 'function f(items: number[]) { items!.sort(); }',
    },
    {
      name: 'void discards the result',
      code: 'function f(items: number[]) { void items.reverse(); }',
    },
    {
      name: 'a copy made with spread',
      code: 'function f(items: number[]) { return [...items].sort(); }',
    },
    {
      name: 'a copy made with slice',
      code: 'function f(items: number[]) { return items.slice().reverse(); }',
    },
    {
      name: 'a mapped array is new',
      code: 'function f(items: number[]) { return items.map((x) => x).sort(); }',
    },
    {
      name: 'Array.from builds a new array',
      code: 'function f(set: Set<number>) { return Array.from(set).sort(); }',
    },
    {
      name: 'Object.keys builds a new array',
      code: 'function f(o: object) { return Object.keys(o).sort(); }',
    },
    {
      name: 'new Array builds a new array',
      code: 'const a = new Array(3).sort();',
    },
    {
      name: 'a local array built in this function',
      code: 'function f(items: number[]) { const copy = [...items]; return copy.sort(); }',
    },
    {
      name: 'a local array that grows by push',
      code: 'function f(xs: number[]) { const out = []; for (const x of xs) out.push(x); return out.sort(); }',
    },
    {
      name: 'an alias of a local array',
      code: 'function f() { const a = []; const b = a; return b.sort(); }',
    },
    {
      name: 'a local built from slice',
      code: 'function f(items: number[]) { const c = items.slice(); return c.reverse(); }',
    },
    {
      name: 'a receiver of unknown type',
      code: 'function f(items) { return items.sort(); }',
    },
    {
      name: 'a string-keyed object with a sort method',
      code: 'function f(table: Table) { return table.sort(); }',
    },
    {
      name: 'a Set has no sort',
      code: 'function f(s: Set<number>) { return s.sort(); }',
    },
    {
      name: 'a union with undefined is not proven',
      code: 'function f(items: number[] | undefined) { return items.sort(); }',
    },
    {
      name: 'a comparator and one more argument is not Array#sort',
      code: 'function f(items: number[]) { return items.sort(a, b); }',
    },
    {
      name: 'reverse takes no argument',
      code: 'function f(items: number[]) { return items.reverse(1); }',
    },
    {
      name: 'optional member',
      code: 'function f(items: number[]) { return items?.sort(); }',
    },
    {
      name: 'optional call',
      code: 'function f(items: number[]) { return items.sort?.(); }',
    },
    {
      name: 'another method',
      code: 'function f(items: number[]) { return items.slice(); }',
    },
    {
      name: 'a dynamic method name',
      code: 'function f(items: number[]) { return items[m](); }',
    },
    {
      name: 'a plain function call',
      code: 'sort();',
    },
    {
      name: 'a once-assigned local that grows is owned, a reassigned one is not tracked',
      code: 'function f(xs: number[]) { let out = []; out = xs; void out; return [...out].sort(); }',
    },
    {
      name: 'an awaited call result is a local, not evidence of sharing',
      code: 'async function f() { let v: number[]; v = await load(); return v.sort(); }',
    },
    {
      name: 'a call result is a local, not evidence of sharing',
      code: 'function f() { const v: number[] = load(); return v.reverse(); }',
    },
    {
      name: 'a call result and a fresh array are both owned',
      code: 'function f(c: boolean) { let v: number[] = load(); if (c) v = []; return v.sort(); }',
    },
    {
      name: 'a self-referencing const does not loop forever',
      code: 'function f() { const a = a; return a.sort(); }',
    },
    {
      name: 'a local from a cyclic chain is bounded',
      code: 'function f() { const a = b; const b = a; return a.sort(); }',
    },
    {
      name: 'a cast alone is not proof of an array',
      code: 'function f(items: unknown) { return (items as number[]).sort(); }',
    },
    {
      name: 'a reassigned local is not tracked',
      code: 'function f(xs: number[]) { let a = []; a = xs; return a.sort(); }',
    },
  ],
  invalid: [
    {
      name: 'a unary operator other than void uses the result',
      code: 'function f(items: number[]) { return !items.sort(); }',
      errors: err,
    },
    {
      name: 'return the result of sorting a parameter',
      code: 'function f(items: number[]) { return items.sort(); }',
      errors: err,
    },
    {
      name: 'sorting with a comparator',
      code: 'function f(items: number[]) { return items.sort((a, b) => a - b); }',
      errors: err,
    },
    {
      name: 'reverse',
      code: 'function f(items: number[]) { return items.reverse(); }',
      errors: err,
    },
    {
      name: 'the result bound to a name',
      code: 'function f(items: number[]) { const sorted = items.sort(); return sorted; }',
      errors: err,
    },
    {
      name: 'an arrow body',
      code: 'const f = (items: number[]) => items.reverse();',
      errors: err,
    },
    {
      name: 'a string-keyed spelling',
      code: "function f(items: number[]) { return items['sort'](); }",
      errors: err,
    },
    {
      name: 'a non-null assertion on the receiver',
      code: 'function f(items?: number[]) { return items!.sort(); }',
      errors: err,
    },
    {
      name: 'a chained use of the result',
      code: 'function f(items: number[]) { return items.sort().map((x) => x); }',
      errors: err,
    },
    {
      name: 'a module-level array is shared between calls',
      code: 'const ITEMS = [3, 1]; export function f() { return ITEMS.sort(); }',
      errors: err,
    },
    {
      name: 'an alias of a parameter is still the caller array',
      code: 'function f(items: number[]) { const a = items; return a.sort(); }',
      errors: err,
    },
    {
      name: 'a local declared in an outer function is shared by the inner call',
      code: 'function f() { const a = [3, 1]; return () => a.sort(); }',
      errors: err,
    },
    {
      name: 'a local that may also hold a parameter is shared',
      code: 'function f(xs: number[]) { let v: number[] = load(); v = xs; return v.sort(); }',
      errors: err,
    },
    {
      name: 'readonly-typed tuple parameter',
      code: 'function f(items: [number, number]) { return items.reverse(); }',
      errors: err,
    },
    {
      name: 'a new Array of another class is not fresh, an annotated array is',
      code: 'function f(items: Array<number>) { return items.sort(); }',
      errors: err,
    },
  ],
});
