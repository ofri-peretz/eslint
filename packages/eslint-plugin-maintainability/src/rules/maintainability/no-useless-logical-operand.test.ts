/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUselessLogicalOperand } from '../../rules/maintainability/no-useless-logical-operand';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-useless-logical-operand', noUselessLogicalOperand, {
  valid: [
    { name: 'no literal operand', code: 'y = a && b;' },
    { name: 'nullish coalescing is not checked', code: 'y = a ?? true;' },
    { name: 'a non-boolean literal on the left', code: 'y = 1 && x;' },
    { name: 'a non-boolean literal on the right', code: 'y = x && 1;' },
    {
      name: 'x && true keeps a non-boolean x outside a boolean context',
      code: 'y = x && true;',
    },
    {
      name: 'x || false keeps a non-boolean x outside a boolean context',
      code: 'y = x || false;',
    },
    {
      name: 'a trailing absorbing literal still evaluates the left side',
      code: 'y = x && false;',
    },
    {
      name: 'a trailing absorbing literal for || still evaluates the left side',
      code: 'y = x || true;',
    },
    {
      name: 'a call before an absorbing literal is kept for its effect',
      code: 'y = f() && false;',
    },
    {
      name: 'a call before an absorbing || literal is kept for its effect',
      code: 'y = f() || true;',
    },
    {
      name: 'a getter read before an absorbing literal is kept',
      code: 'y = a.b || true;',
    },
    {
      name: 'right operand of a chain is not the same operator',
      code: 'y = (x || true) && z;',
    },
    {
      name: 'the logical expression is the right child of its parent',
      code: 'y = z && (x && true);',
    },
    {
      name: 'the literal is not an operand of the test',
      code: 'y = c ? x && true : 1;',
    },
    {
      name: 'a unary other than ! does not read truthiness',
      code: 'y = -(x && true);',
    },
    {
      name: 'a wrapped logical expression is not a boolean context',
      code: 'if ((x && true) as boolean) {}',
    },
    {
      name: 'a string subscript call before a literal is kept',
      code: "y = a['b']() && false;",
    },
    {
      name: 'a computed key is not a literal operand',
      code: 'y = { [k]: x && 1 };',
    },
    {
      name: 'optional chaining on the left is not boolean',
      code: 'y = a?.b && true;',
    },
    {
      name: 'a shadowed Boolean is not a literal',
      code: 'const Boolean = f; y = Boolean && x;',
    },
    {
      name: 'a sequence expression on the left is not boolean',
      code: 'y = (a, b) && true;',
    },
    {
      name: 'a user method named like a literal is not a literal',
      code: 'y = a.true() && x;',
    },
    {
      name: 'a spread element is not a logical operand',
      code: 'y = [...a, x];',
    },
  ],
  invalid: [
    {
      name: 'true && x',
      code: 'y = true && x;',
      errors: [
        { messageId: 'uselessOperand', line: 1, column: 5, endColumn: 9 },
      ],
    },
    {
      name: 'false || x',
      code: 'y = false || x;',
      errors: [{ messageId: 'uselessOperand', column: 5, endColumn: 10 }],
    },
    {
      name: 'false && x never evaluates x',
      code: 'y = false && f();',
      errors: [{ messageId: 'uselessOperand', column: 14, endColumn: 17 }],
    },
    {
      name: 'true || x never evaluates x',
      code: 'y = true || f();',
      errors: [{ messageId: 'uselessOperand', column: 13, endColumn: 16 }],
    },
    {
      name: 'a call on the right of a neutral literal is kept',
      code: 'y = true && f();',
      errors: [{ messageId: 'uselessOperand', column: 5 }],
    },
    {
      name: 'a wrapped literal on the left',
      code: 'y = (true as boolean) && x;',
      errors: [{ messageId: 'uselessOperand' }],
    },
    {
      name: 'a satisfies-wrapped literal on the left',
      code: 'y = (false satisfies boolean) || x;',
      errors: [{ messageId: 'uselessOperand' }],
    },
    {
      name: 'a negation before a trailing true',
      code: 'y = !a && true;',
      errors: [{ messageId: 'uselessOperand', column: 11 }],
    },
    {
      name: 'a comparison before a trailing false in ||',
      code: 'y = (a < b) || false;',
      errors: [{ messageId: 'uselessOperand', column: 16 }],
    },
    {
      name: 'an instanceof before a trailing true',
      code: 'y = (a instanceof B) && true;',
      errors: [{ messageId: 'uselessOperand' }],
    },
    {
      name: 'a wrapped boolean-valued left side',
      code: 'y = ((a < b) as boolean) && (true as boolean);',
      errors: [{ messageId: 'uselessOperand' }],
    },
    {
      name: 'if test',
      code: 'if (x && true) {}',
      errors: [{ messageId: 'uselessOperand' }],
    },
    {
      name: 'while test',
      code: 'while (x || false) {}',
      errors: [{ messageId: 'uselessOperand' }],
    },
    {
      name: 'do-while test',
      code: 'do {} while (x && true);',
      errors: [{ messageId: 'uselessOperand' }],
    },
    {
      name: 'for test',
      code: 'for (;x && true;) {}',
      errors: [{ messageId: 'uselessOperand' }],
    },
    {
      name: 'conditional test',
      code: 'y = (x && true) ? 1 : 2;',
      errors: [{ messageId: 'uselessOperand' }],
    },
    {
      name: 'negated operand',
      code: 'y = !(x && true);',
      errors: [{ messageId: 'uselessOperand' }],
    },
    {
      name: 'a call on the left of a literal in a boolean context is kept',
      code: 'if (f() && true) {}',
      errors: [{ messageId: 'uselessOperand' }],
    },
    {
      name: 'a middle operand of a && chain',
      code: 'y = x && true && z;',
      errors: [{ messageId: 'uselessOperand', column: 10 }],
    },
    {
      name: 'a middle operand of a || chain',
      code: 'y = x || false || z;',
      errors: [{ messageId: 'uselessOperand', column: 10 }],
    },
    {
      name: 'a parenthesised sequence before a literal in a boolean context',
      code: 'if ((a, b) && true) {}',
      errors: [{ messageId: 'uselessOperand' }],
    },
    {
      name: 'a comment between the operands does not change the report',
      code: 'y = !a /* keep */ && true;',
      errors: [{ messageId: 'uselessOperand' }],
    },
  ],
});
