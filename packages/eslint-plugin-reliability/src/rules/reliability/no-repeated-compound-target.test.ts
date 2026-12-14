/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noRepeatedCompoundTarget } from './no-repeated-compound-target';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-repeated-compound-target', noRepeatedCompoundTarget, {
  valid: [
    { name: 'plain compound assignment', code: 'a += b;' },
    { name: 'full assignment', code: 'a = a + b;' },
    { name: 'different operator on the right', code: 'a += a * b;' },
    {
      name: 'non-commutative with the target on the right',
      code: 'a -= b - a;',
    },
    { name: 'different target', code: 'a += b + c;' },
    { name: 'logical assignment', code: 'a ||= a || b;' },
    { name: 'call is not a reference', code: 'f().x += f().x + 1;' },
    { name: 'optional member', code: 'a.b += a?.b + 1;' },
    { name: 'different property', code: 'a.b += a.c + 1;' },
    { name: 'computed versus dot', code: 'a.b += a[b] + 1;' },
    { name: 'different index', code: 'a[0] += a[1] + 1;' },
    {
      name: 'computed variable versus computed literal',
      code: "a[k] += a['k'] + 1;",
    },
    {
      name: 'different private field',
      code: 'class A { #x = 0; #y = 0; m() { this.#x += this.#y + 1; } }',
    },
  ],
  invalid: [
    {
      name: 'same computed variable index',
      code: 'a[i] += a[i] + 1;',
      errors: [
        {
          messageId: 'repeatedTarget',
          suggestions: [{ messageId: 'dropTarget', output: 'a[i] += 1;' }],
        },
      ],
    },
    {
      name: 'dot target, index on the right',
      code: 'a.x += a["x"] + b;',
      errors: [
        {
          messageId: 'repeatedTarget',
          suggestions: [{ messageId: 'dropTarget', output: 'a.x += b;' }],
        },
      ],
    },
    {
      name: 'private field',
      code: 'class A { #x = 0; m() { this.#x += this.#x + b; } }',
      errors: [
        {
          messageId: 'repeatedTarget',
          suggestions: [
            {
              messageId: 'dropTarget',
              output: 'class A { #x = 0; m() { this.#x += b; } }',
            },
          ],
        },
      ],
    },
    {
      name: 'type assertion on the right',
      code: 'a += (a as number) + b;',
      errors: [
        {
          messageId: 'repeatedTarget',
          suggestions: [{ messageId: 'dropTarget', output: 'a += b;' }],
        },
      ],
    },
    {
      name: 'non-null assertion on the right',
      code: 'a += a! + b;',
      errors: [
        {
          messageId: 'repeatedTarget',
          suggestions: [{ messageId: 'dropTarget', output: 'a += b;' }],
        },
      ],
    },
    {
      name: 'satisfies on the target',
      code: '(a satisfies number) += a + b;',
      errors: [
        {
          messageId: 'repeatedTarget',
          suggestions: [
            { messageId: 'dropTarget', output: '(a satisfies number) += b;' },
          ],
        },
      ],
    },
    {
      name: 'addition',
      code: 'a += a + b;',
      errors: [
        {
          messageId: 'repeatedTarget',
          suggestions: [{ messageId: 'dropTarget', output: 'a += b;' }],
        },
      ],
    },
    {
      name: 'commutative with the target on the right',
      code: 'x *= y * x;',
      errors: [
        {
          messageId: 'repeatedTarget',
          suggestions: [{ messageId: 'dropTarget', output: 'x *= y;' }],
        },
      ],
    },
    {
      name: 'member target with a parenthesised operand',
      code: 'this.count -= this.count - (n + 1);',
      errors: [
        {
          messageId: 'repeatedTarget',
          suggestions: [
            { messageId: 'dropTarget', output: 'this.count -= n + 1;' },
          ],
        },
      ],
    },
    {
      name: 'index target',
      code: "a['k'] <<= a['k'] << 2;",
      errors: [
        {
          messageId: 'repeatedTarget',
          suggestions: [{ messageId: 'dropTarget', output: "a['k'] <<= 2;" }],
        },
      ],
    },
    {
      name: 'no suggestion when a comment would be lost',
      code: 'a += a /* why */ + b;',
      errors: [{ messageId: 'repeatedTarget', suggestions: [] }],
    },
  ],
});
