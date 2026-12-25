/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUselessCompoundAssignment } from '../../rules/maintainability/no-useless-compound-assignment';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-useless-compound-assignment', noUselessCompoundAssignment, {
  valid: [
    { name: 'a different operator', code: 'let x = 1; x |= 0;' },
    { name: 'modulo by one is the fraction', code: 'let x = 1; x %= 1;' },
    { name: 'a non-neutral value', code: 'let x = 1; x += 1;' },
    { name: 'a zero multiplier', code: 'let x = 1; x *= 0;' },
    { name: 'a variable on the right', code: 'let x = 1; x += y;' },
    { name: 'a BigInt zero', code: 'let x = 1; x += 0n;' },
    { name: 'a string zero', code: "let x = 1; x += '0';" },
    { name: 'a plain assignment', code: 'let x = 1; x = 0;' },
    { name: 'a member target', code: 'const o = { a: 1 }; o.a += 0;' },
    {
      name: 'a string subscript target',
      code: "const o = { a: 1 }; o['a'] += 0;",
    },
    { name: 'an undeclared global', code: 'x += 0;' },
    {
      name: 'a parameter may be a string',
      code: 'function f(x) { x += 0; return x; }',
    },
    {
      name: 'a redeclared var has two definitions',
      code: 'var x = 1; var x = 2; x += 0;',
    },
    { name: 'var is hoisted', code: 'var x = 1; x += 0;' },
    {
      name: 'a declaration without a value is undefined',
      code: 'let x; x += 0;',
    },
    {
      name: 'a string initialiser concatenates',
      code: "let x = 'a'; x += 0;",
    },
    { name: 'an unknown initialiser', code: 'let x = f(); x += 0;' },
    {
      name: 'a for-of binding has no number initialiser',
      code: 'for (let x of xs) { x += 0; }',
    },
    {
      name: 'a destructured binding is not proven',
      code: 'let { x } = o; x += 0;',
    },
    {
      name: 'a string is assigned elsewhere',
      code: "let x = 1; x = 'a'; x += 0;",
    },
    {
      name: 'an unknown value is assigned elsewhere',
      code: 'let x = 1; x = y; x += 0;',
    },
    {
      name: 'a string is appended elsewhere',
      code: "let x = 1; x += 'a'; x += 0;",
    },
    {
      name: 'a logical assignment may store anything',
      code: 'let x = 1; x ||= y; x += 0;',
    },
    {
      name: 'a destructuring assignment writes an unknown value',
      code: 'let x = 1; [x] = a; x += 0;',
    },
    {
      name: 'a for-in loop writes a string',
      code: 'let x = 1; for (x in o) {} x += 0;',
    },
    {
      name: 'a closure writes a string',
      code: "let x = 1; const f = () => { x = 'a'; }; x += 0;",
    },
    {
      name: 'a shadowed variable is not the numeric one',
      code: 'let x = 1; function f(x) { x += 0; }',
    },
    {
      name: 'a function declaration is not a variable',
      code: 'function x() {} x += 0;',
    },
    {
      name: 'an array initialiser is not a number',
      code: 'let x = 1; let y = [...a, , b]; y += 0;',
    },
  ],
  invalid: [
    {
      name: 'x += 0',
      code: 'let x = 1; x += 0;',
      errors: [
        { messageId: 'uselessAssignment', line: 1, column: 12, endColumn: 18 },
      ],
    },
    {
      name: 'x -= 0',
      code: 'let x = 1; x -= 0;',
      errors: [{ messageId: 'uselessAssignment' }],
    },
    {
      name: 'x *= 1',
      code: 'let x = 2; x *= 1;',
      errors: [{ messageId: 'uselessAssignment' }],
    },
    {
      name: 'x /= 1',
      code: 'let x = 2; x /= 1;',
      errors: [{ messageId: 'uselessAssignment' }],
    },
    {
      name: 'x **= 1',
      code: 'let x = 2; x **= 1;',
      errors: [{ messageId: 'uselessAssignment' }],
    },
    {
      name: 'a decimal zero',
      code: 'let x = 1; x += 0.0;',
      errors: [{ messageId: 'uselessAssignment' }],
    },
    {
      name: 'a const throws, but the assignment is still useless',
      code: 'const x = 1; x += 0;',
      errors: [{ messageId: 'uselessAssignment' }],
    },
    {
      name: 'the value is used by another expression',
      code: 'let x = 1; f(x += 0);',
      errors: [{ messageId: 'uselessAssignment' }],
    },
    {
      name: 'numeric writes elsewhere',
      code: 'let x = 1; x = 5; x++; x -= y; x += 2; x *= 1;',
      errors: [{ messageId: 'uselessAssignment' }],
    },
    {
      name: 'a numeric write inside a closure',
      code: 'let x = 1; const f = () => { x = 3; }; x += 0;',
      errors: [{ messageId: 'uselessAssignment' }],
    },
    {
      name: 'a type assertion on the initialiser and the value',
      code: 'let x = 1 as number; x += 0 as number;',
      errors: [{ messageId: 'uselessAssignment' }],
    },
    {
      name: 'a parenthesised neutral value',
      code: 'let x = 1; x += (0);',
      errors: [{ messageId: 'uselessAssignment' }],
    },
    {
      name: 'a comment inside the assignment',
      code: 'let x = 1; x /* a */ += /* b */ 0;',
      errors: [{ messageId: 'uselessAssignment' }],
    },
    {
      name: 'a sequence expression as the statement',
      code: 'let x = 1; (x += 0, f());',
      errors: [{ messageId: 'uselessAssignment' }],
    },
    {
      name: 'a for-update expression',
      code: 'for (let i = 0; i < 3; i += 0) {}',
      errors: [{ messageId: 'uselessAssignment' }],
    },
  ],
});
