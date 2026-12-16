/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noConfusingArrayWith } from './no-confusing-array-with';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-confusing-array-with', noConfusingArrayWith, {
  valid: [
    { name: 'Map is not an array', code: 'new Map().with(-1, 1);' },
    {
      name: 'namespaced constructor is unknown',
      code: 'new ns.Arr().with(-1, 1);',
    },
    { name: 'positive index', code: 'arr.with(0, x);' },
    { name: 'length minus one', code: 'arr.with(arr.length - 1, x);' },
    { name: 'other array length', code: 'arr.with(other.length, x);' },
    { name: 'object receiver', code: 'const o = {}; o.with(-1, x);' },
    { name: 'no args', code: 'arr.with();' },
    { name: 'optional call', code: 'arr.with?.(-1, x);' },
    { name: 'optional member', code: 'arr?.with(-1, x);' },
    { name: 'other method', code: 'arr.at(-1);' },
    { name: 'plain call', code: 'with_(-1);' },
    { name: 'negative zero', code: 'arr.with(-0, x);' },
    { name: 'optional length', code: 'arr.with(arr?.length, x);' },
    { name: 'negative identifier', code: 'arr.with(-i, x);' },
  ],
  invalid: [
    {
      name: 'typed array negative index',
      code: 'new Uint8Array(2).with(-1, 1);',
      errors: [{ messageId: 'negativeIndex' }],
    },
    {
      name: 'length index',
      code: 'arr.with(arr.length, x);',
      errors: [{ messageId: 'lengthIndex' }],
    },
    {
      name: 'negative literal',
      code: 'arr.with(-1, x);',
      errors: [{ messageId: 'negativeIndex' }],
    },
    {
      name: 'negative bigint',
      code: 'arr.with(-1n, x);',
      errors: [{ messageId: 'negativeIndex' }],
    },
    {
      name: 'member chain length',
      code: 'this.items.with(this.items.length, x);',
      errors: [{ messageId: 'lengthIndex' }],
    },
    {
      name: 'string subscript',
      code: 'this["items"]["with"](this.items["length"], x);',
      errors: [{ messageId: 'lengthIndex' }],
    },
    {
      name: 'dynamic key receiver',
      code: 'a[i].with(a[i].length, x);',
      errors: [{ messageId: 'lengthIndex' }],
    },
    {
      name: 'mixed subscript',
      code: 'a["b"].with(a.b.length, x);',
      errors: [{ messageId: 'lengthIndex' }],
    },
  ],
});
