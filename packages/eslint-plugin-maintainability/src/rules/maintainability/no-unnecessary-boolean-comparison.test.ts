/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnnecessaryBooleanComparison } from '../../rules/maintainability/no-unnecessary-boolean-comparison';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run(
  'no-unnecessary-boolean-comparison',
  noUnnecessaryBooleanComparison,
  {
    valid: [
      {
        name: 'plain identifier against true is not known boolean',
        code: 'if (ok === true) {}',
      },
      {
        name: 'arithmetic against true is not boolean-valued',
        code: 'x = (a + b) === true;',
      },
      { name: 'negative unary is not boolean', code: 'x = -a === true;' },
      { name: 'loose equality is not checked', code: 'x = (a < b) == true;' },
      {
        name: 'two boolean literals have no expression',
        code: 'x = true === false;',
      },
      {
        name: 'a non-boolean literal is not a boolean literal',
        code: 'x = (a < b) === 1;',
      },
      { name: 'a boolean literal against a plain value', code: 'x = y === 1;' },
      { name: 'comparison against a non-literal', code: 'x = (a < b) === c;' },
      {
        name: 'logical expression is not known boolean',
        code: 'x = (a && b) === true;',
      },
      { name: 'typeof is not boolean-valued', code: 'x = typeof a === true;' },
      { name: 'unary plus is not boolean-valued', code: 'x = +a === true;' },
      { name: 'void is not boolean-valued', code: 'x = void a === false;' },
      {
        name: 'multiplication is not boolean-valued',
        code: 'x = (a * b) === true;',
      },
      {
        name: 'bitwise or is not boolean-valued',
        code: 'x = (a | b) !== false;',
      },
      {
        name: 'loose inequality is not checked',
        code: 'x = (a < b) != false;',
      },
      {
        name: 'loose equality against a boolean on the left',
        code: 'x = true == !a;',
      },
      {
        name: 'a literal on the left against a plain identifier',
        code: 'x = true === a;',
      },
      {
        name: 'a literal on the left against arithmetic',
        code: 'x = false !== a + b;',
      },
      { name: 'two non-literals', code: 'x = !a === !b;' },
      {
        name: 'a call is not syntactically boolean',
        code: 'x = f() === true;',
      },
    ],
    invalid: [
      {
        name: 'negation compared to true',
        code: 'if (!done === true) {}',
        errors: [{ messageId: 'booleanComparison' }],
      },
      {
        name: 'negation compared to false on the left',
        code: 'x = false === !done;',
        errors: [{ messageId: 'booleanComparison' }],
      },
      {
        name: 'comparison compared to true',
        code: 'x = (a < b) === true;',
        errors: [{ messageId: 'booleanComparison' }],
      },
      {
        name: 'strict not-equal to false',
        code: 'x = (a !== b) !== false;',
        errors: [{ messageId: 'booleanComparison' }],
      },
      {
        name: 'in operator',
        code: "x = ('a' in b) === true;",
        errors: [{ messageId: 'booleanComparison' }],
      },
      {
        name: 'instanceof operator',
        code: 'x = (a instanceof B) === false;',
        errors: [{ messageId: 'booleanComparison' }],
      },
      {
        name: 'relational operators are boolean',
        code: 'x = (a <= b) === true;',
        errors: [{ messageId: 'booleanComparison' }],
      },
      {
        name: 'greater than is boolean',
        code: 'x = (a > b) !== true;',
        errors: [{ messageId: 'booleanComparison' }],
      },
      {
        name: 'greater or equal is boolean',
        code: 'x = (a >= b) === false;',
        errors: [{ messageId: 'booleanComparison' }],
      },
      {
        name: 'strict equality is boolean',
        code: 'x = (a === b) === true;',
        errors: [{ messageId: 'booleanComparison' }],
      },
      {
        name: 'loose inequality is boolean',
        code: 'x = (a != b) === false;',
        errors: [{ messageId: 'booleanComparison' }],
      },
      {
        name: 'strict not-equal compared to true on the right',
        code: 'x = (a !== b) === true;',
        errors: [{ messageId: 'booleanComparison' }],
      },
      {
        name: 'less than is boolean',
        code: 'x = (a < b) !== false;',
        errors: [{ messageId: 'booleanComparison' }],
      },
      {
        name: 'negation with a not-equal comparison',
        code: 'x = !a !== true;',
        errors: [{ messageId: 'booleanComparison' }],
      },
      {
        name: 'literal on the left of a not-equal comparison',
        code: 'x = true !== (a < b);',
        errors: [{ messageId: 'booleanComparison' }],
      },
      {
        name: 'in operator, literal on the left',
        code: "x = false !== ('a' in b);",
        errors: [{ messageId: 'booleanComparison' }],
      },
      {
        name: 'the report spans the whole comparison',
        code: 'x = (a < b) === true;',
        errors: [
          { messageId: 'booleanComparison', line: 1, column: 5, endColumn: 21 },
        ],
      },
      {
        name: 'equality is boolean',
        code: 'x = (a == b) === true;',
        errors: [{ messageId: 'booleanComparison' }],
      },
    ],
  },
);
