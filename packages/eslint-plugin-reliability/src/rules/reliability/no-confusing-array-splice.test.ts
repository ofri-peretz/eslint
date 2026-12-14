/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noConfusingArraySplice } from './no-confusing-array-splice';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-confusing-array-splice', noConfusingArraySplice, {
  valid: [
    { name: 'negated variable delete count', code: 'list.splice(0, -k, v);' },
    { name: 'negated variable start', code: 'list.splice(-i, 0, v);' },
    { name: 'delete two', code: 'arr.splice(i, 2, x);' },
    { name: 'two args', code: 'arr.splice(-1, 1);' },
    { name: 'insert at 0', code: 'arr.splice(0, 0, x);' },
    { name: 'dynamic count', code: 'arr.splice(i, n, x);' },
    { name: 'spread arg', code: 'arr.splice(...a, 1, x);' },
    { name: 'object receiver', code: 'const o = {}; o.splice(i, 1, x);' },
    { name: 'optional call', code: 'arr.splice?.(i, 1, x);' },
    { name: 'other method', code: 'arr.slice(i, 1, x);' },
    { name: 'plain call', code: 'splice(i, 1, x);' },
    { name: 'string count', code: "arr.splice(i, '1', x);" },
  ],
  invalid: [
    {
      name: 'replace one',
      code: 'arr.splice(i, 1, x);',
      errors: [{ messageId: 'replaceOneElement' }],
    },
    {
      name: 'insert at -1',
      code: 'arr.splice(-1, 0, x);',
      errors: [{ messageId: 'insertAtNegativeOne' }],
    },
    {
      name: 'toSpliced replace',
      code: 'const b = arr.toSpliced(2, 1, x);',
      errors: [{ messageId: 'replaceOneElement' }],
    },
    {
      name: 'double negation start',
      code: 'arr.splice(-(1), 0, x);',
      errors: [{ messageId: 'insertAtNegativeOne' }],
    },
  ],
});
