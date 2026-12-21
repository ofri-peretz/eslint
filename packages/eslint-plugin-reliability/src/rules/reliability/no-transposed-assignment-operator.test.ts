/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noTransposedAssignmentOperator } from './no-transposed-assignment-operator';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run(
  'no-transposed-assignment-operator',
  noTransposedAssignmentOperator,
  {
    valid: [
      { name: 'a compound assignment', code: `x += 1;` },
      { name: 'assigning a negative number with a space', code: `x = -1;` },
      { name: 'assigning a negation with a space', code: `x = !y;` },
      { name: 'no spaces at all is a compact style', code: `x=-1;` },
      { name: 'an initialiser with a space', code: `let x = +y;` },
      { name: 'a typeof right side', code: `x =typeof y;` },
      { name: 'a comparison', code: `if (x == -1) {}` },
      {
        name: 'a declarator cannot be a typo for -=: unary on a parenthesised operand',
        code: `var x =-(a);`,
      },
      { name: 'a declarator with a tight unary operand', code: `let y =-z;` },
      { name: 'a tight negated declarator', code: `const n =!ready;` },
    ],
    invalid: [
      {
        name: 'x =+ 1',
        code: `x =+ 1;`,
        errors: [
          {
            messageId: 'noTransposedAssignmentOperator',
            suggestions: [
              { messageId: 'useCompound', output: `x += 1;` },
              { messageId: 'separate', output: `x = + 1;` },
            ],
          },
        ],
      },
      {
        name: 'x =- 1',
        code: `x =- 1;`,
        errors: [
          {
            messageId: 'noTransposedAssignmentOperator',
            suggestions: [
              { messageId: 'useCompound', output: `x -= 1;` },
              { messageId: 'separate', output: `x = - 1;` },
            ],
          },
        ],
      },
      {
        name: 'x =! y offers only the separated form',
        code: `x =! y;`,
        errors: [
          {
            messageId: 'noTransposedAssignmentOperator',
            suggestions: [{ messageId: 'separate', output: `x = ! y;` }],
          },
        ],
      },
      {
        name: 'a variable initialiser has no compound form',
        code: `let total =- 5;`,
        errors: [
          {
            messageId: 'noTransposedAssignmentOperator',
            suggestions: [
              { messageId: 'separate', output: `let total = - 5;` },
            ],
          },
        ],
      },
    ],
  },
);
