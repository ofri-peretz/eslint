/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noRedundantAssignment } from '../../rules/maintainability/no-redundant-assignment';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-redundant-assignment', noRedundantAssignment, {
  valid: [
    { name: 'different values', code: 'let a = 1; a = 2;' },
    { name: 'a call in between may change it', code: 'let a = 1; f(); a = 1;' },
    { name: 'self assignment is a different rule', code: 'let a = 1; a = a;' },
    { name: 'a non-simple right-hand side', code: 'let a = f(); a = f();' },
    {
      name: 'a copied value changes after its source is written',
      code: 'let a = b; b = 1; a = b;',
    },
    { name: 'regex literals are fresh objects', code: 'let a = /x/; a = /x/;' },
    { name: 'a different variable', code: 'a = 1; b = 1;' },
  ],
  invalid: [
    {
      name: 'declaration then same assignment',
      code: 'let a = 1; a = 1;',
      errors: [
        { messageId: 'redundantAssignment', data: { name: 'a' }, column: 12 },
      ],
    },
    {
      name: 'two assignments',
      code: 'a = "x"; a = "x";',
      errors: [{ messageId: 'redundantAssignment' }],
    },
    {
      name: 'copy repeated',
      code: 'a = b; a = b;',
      errors: [{ messageId: 'redundantAssignment' }],
    },
    {
      name: 'unrelated assignment between',
      code: 'a = 1; b = 2; a = 1;',
      errors: [{ messageId: 'redundantAssignment', column: 15 }],
    },
    {
      name: 'inside a block',
      code: 'function f() { a = true; a = true; }',
      errors: [{ messageId: 'redundantAssignment' }],
    },
  ],
});
