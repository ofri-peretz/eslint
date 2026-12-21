/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noDuplicateTypeConstituent } from './no-duplicate-type-constituent';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-duplicate-type-constituent', noDuplicateTypeConstituent, {
  valid: [
    {
      name: 'distinct union members',
      code: 'type T = string | number | boolean;',
    },
    { name: 'distinct intersection members', code: 'type T = A & B & C;' },
    {
      name: 'the same type in two different unions',
      code: 'type T = A | B; type U = A | C;',
    },
    {
      name: 'a union nested in an intersection with the same member',
      code: 'type T = A & (A | B);',
    },
    {
      name: 'same name with different type arguments',
      code: 'type T = Array<string> | Array<number>;',
    },
    { name: 'distinct literal types', code: "type T = 'a' | 'b' | 1 | 2;" },
    {
      name: 'distinct object types',
      code: 'type T = { a: string } | { a: number };',
    },
    { name: 'a single member', code: 'type T = | A;' },
  ],
  invalid: [
    {
      name: 'duplicate in a union',
      code: 'type T = string | number | string;',
      errors: [
        {
          messageId: 'duplicateConstituent',
          data: { kind: 'union' },
          column: 28,
        },
      ],
    },
    {
      name: 'duplicate in an intersection',
      code: 'type T = A & B & A;',
      errors: [
        { messageId: 'duplicateConstituent', data: { kind: 'intersection' } },
      ],
    },
    {
      name: 'every repeat after the first is reported',
      code: 'type T = A | B | A | A;',
      errors: [
        { messageId: 'duplicateConstituent' },
        { messageId: 'duplicateConstituent' },
      ],
    },
    {
      name: 'whitespace does not hide a duplicate',
      code: 'type T = Array<string> | Array< string >;',
      errors: [{ messageId: 'duplicateConstituent' }],
    },
    {
      name: 'comments do not hide a duplicate',
      code: 'type T = A | /* again */ A;',
      errors: [{ messageId: 'duplicateConstituent' }],
    },
    {
      name: 'duplicate generic members',
      code: 'type T = Promise<string> | Promise<string>;',
      errors: [{ messageId: 'duplicateConstituent' }],
    },
    {
      name: 'duplicate object literal types',
      code: 'type T = { a: string } | { a: string };',
      errors: [{ messageId: 'duplicateConstituent' }],
    },
    {
      name: 'duplicate in a parameter type',
      code: 'function f(x: string | null | string) {}',
      errors: [{ messageId: 'duplicateConstituent' }],
    },
    {
      name: 'duplicate in a nested union',
      code: 'type T = Array<A | B | A>;',
      errors: [{ messageId: 'duplicateConstituent' }],
    },
  ],
});
