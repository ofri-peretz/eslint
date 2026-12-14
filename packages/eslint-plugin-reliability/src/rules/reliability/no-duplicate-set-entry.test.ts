/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noDuplicateSetEntry } from './no-duplicate-set-entry';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-duplicate-set-entry', noDuplicateSetEntry, {
  valid: [
    { name: 'distinct strings', code: 'new Set(["a", "b"]);' },
    { name: 'objects are distinct', code: 'new Set([{}, {}]);' },
    { name: 'arrays are distinct', code: 'new Set([[], []]);' },
    { name: 'calls are distinct', code: 'new Set([next(), next()]);' },
    { name: 'regexes are distinct', code: 'new Set([/a/, /a/]);' },
    { name: 'spread ignored', code: 'new Set([...a, ...a]);' },
    { name: 'not new', code: 'Set([1, 1]);' },
    { name: 'local Set', code: 'const Set = Map; new Set([[1, 1], [1, 1]]);' },
    { name: '1 and "1" differ', code: 'new Set([1, "1"]);' },
    { name: 'unknown unary', code: 'new Set([+x, +x]);' },
    { name: 'typeof', code: 'new Set([typeof a, "x"]);' },
    { name: 'bit operators not folded', code: 'new Set([1 | 2, 3]);' },
    {
      name: 'string concatenation not folded',
      code: 'new Set(["a" + "b", "ab"]);',
    },
    { name: 'computed member', code: 'new Set([a[i], a[j]]);' },
    { name: 'template with expressions', code: 'new Set([`${a}`, `${a}`]);' },
    { name: 'typeof not folded', code: 'new Set([typeof 1, "number"]);' },
    {
      name: 'private in',
      code: 'class C { #a; m(o) { return new Set([#a in o, true]); } }',
    },
    { name: 'no arguments', code: 'new Set();' },
    { name: 'not an array', code: 'new Set(xs);' },
  ],
  invalid: [
    {
      name: 'repeated string',
      code: 'new Set(["a", "b", "a"]);',
      errors: [{ messageId: 'duplicateEntry' }],
    },
    {
      name: '0 and -0',
      code: 'new Set([0, -0]);',
      errors: [{ messageId: 'duplicateEntry' }],
    },
    {
      name: 'NaN twice',
      code: 'new Set([NaN, NaN]);',
      errors: [{ messageId: 'duplicateEntry' }],
    },
    {
      name: 'hole and undefined',
      code: 'new Set([, undefined]);',
      errors: [{ messageId: 'duplicateEntry' }],
    },
    {
      name: 'two holes',
      code: 'new Set([, ,]);',
      errors: [{ messageId: 'duplicateEntry' }],
    },
    {
      name: 'same member path',
      code: 'new Set([foo.bar, foo["bar"]]);',
      errors: [{ messageId: 'duplicateEntry' }],
    },
    {
      name: 'folded arithmetic',
      code: 'new Set([2, 1 + 1]);',
      errors: [{ messageId: 'duplicateEntry' }],
    },
    {
      name: 'template',
      code: 'new Set([`a`, "a"]);',
      errors: [{ messageId: 'duplicateEntry' }],
    },
    {
      name: 'const value',
      code: 'const A = 1; new Set([A, 1]);',
      errors: [{ messageId: 'duplicateEntry' }],
    },
    {
      name: 'three copies',
      code: 'new Set([x, x, x]);',
      errors: [
        { messageId: 'duplicateEntry' },
        { messageId: 'duplicateEntry' },
      ],
    },
    {
      name: 'type assertion',
      code: 'new Set([1, 1] as number[]);',
      errors: [{ messageId: 'duplicateEntry' }],
    },
    {
      name: 'negation',
      code: 'new Set([!0, true]);',
      errors: [{ messageId: 'duplicateEntry' }],
    },
    {
      name: 'void',
      code: 'new Set([void 0, undefined]);',
      errors: [{ messageId: 'duplicateEntry' }],
    },
    {
      name: 'subtraction',
      code: 'new Set([1 - 1, 0]);',
      errors: [{ messageId: 'duplicateEntry' }],
    },
    {
      name: 'multiplication',
      code: 'new Set([2 * 3, 6]);',
      errors: [{ messageId: 'duplicateEntry' }],
    },
    {
      name: 'division',
      code: 'new Set([6 / 3, 2]);',
      errors: [{ messageId: 'duplicateEntry' }],
    },
    {
      name: 'remainder',
      code: 'new Set([5 % 3, 2]);',
      errors: [{ messageId: 'duplicateEntry' }],
    },
    {
      name: 'power',
      code: 'new Set([2 ** 3, 8]);',
      errors: [{ messageId: 'duplicateEntry' }],
    },
    {
      name: 'this member',
      code: 'new Set([this.a, this.a]);',
      errors: [{ messageId: 'duplicateEntry' }],
    },
    {
      name: 'bigint negation',
      code: 'new Set([-1n, -1n]);',
      errors: [{ messageId: 'duplicateEntry' }],
    },
    {
      name: 'local binding twice',
      code: 'function f(x) { return new Set([x, x]); }',
      errors: [{ messageId: 'duplicateEntry' }],
    },
  ],
});
