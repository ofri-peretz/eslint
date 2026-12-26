/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noArrayConcatInLoop } from './no-array-concat-in-loop';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

const err = [{ messageId: 'concatInLoop' as const }];

ruleTester.run('no-array-concat-in-loop', noArrayConcatInLoop, {
  valid: [
    {
      name: 'a member target is not the accumulator',
      code: 'let a = []; for (const x of xs) { a.b = a.concat(x); }',
    },
    {
      name: 'a const accumulator cannot be reassigned',
      code: 'const a = []; for (const x of xs) { a = a.concat(x); }',
    },
    {
      name: 'a function declaration in the loop owns its body',
      code: 'let a = []; for (const x of xs) { function g() { a = a.concat(x); } }',
    },
    {
      name: 'a function expression in the loop owns its body',
      code: 'let a = []; for (const x of xs) { const g = function () { a = a.concat(x); }; }',
    },
    {
      name: 'a member target is not a variable',
      code: 'let a = []; for (const x of xs) { o.a = a.concat(x); }',
    },
    {
      name: 'a plain function call',
      code: 'let a = []; for (const x of xs) { a = concat(a, x); }',
    },
    {
      name: 'a receiver that is not the variable',
      code: 'let a = []; for (const x of xs) { a = this.b.concat(x); }',
    },
    {
      name: 'a literal receiver',
      code: 'let a = []; for (const x of xs) { a = [].concat(a, x); }',
    },
    {
      name: 'a destructured declaration',
      code: 'let [a] = []; for (const x of xs) { a = a.concat(x); }',
    },
    {
      name: 'push instead',
      code: 'let a = []; for (const x of xs) { a.push(x); }',
    },
    {
      name: 'concat outside a loop',
      code: 'let a = []; a = a.concat(xs);',
    },
    {
      name: 'the array is declared inside the loop body',
      code: 'for (const x of xs) { let a = []; a = a.concat(x); use(a); }',
    },
    {
      name: 'a string accumulator is not an array',
      code: "let s = ''; for (const x of xs) { s = s.concat(x); }",
    },
    {
      name: 'an accumulator of unknown type',
      code: 'let a = start(); for (const x of xs) { a = a.concat(x); }',
    },
    {
      name: 'a non-empty initial array',
      code: 'let a = [1]; for (const x of xs) { a = a.concat(x); }',
    },
    {
      name: 'a const cannot be reassigned',
      code: 'const a = []; for (const x of xs) { void a.concat(x); }',
    },
    {
      name: 'a parameter is not started as []',
      code: 'function f(a) { for (const x of xs) { a = a.concat(x); } return a; }',
    },
    {
      name: 'a declaration without an initialiser',
      code: 'let a; for (const x of xs) { a = a.concat(x); }',
    },
    {
      name: 'a destructured binding',
      code: 'let [a] = [[]]; for (const x of xs) { a = a.concat(x); }',
    },
    {
      name: 'the result goes to another variable',
      code: 'let a = []; let b = []; for (const x of xs) { b = a.concat(x); }',
    },
    {
      name: 'a compound assignment',
      code: 'let a = []; for (const x of xs) { a += a.concat(x); }',
    },
    {
      name: 'the target is a member, not a variable',
      code: 'let a = []; for (const x of xs) { o.a = a.concat(x); }',
    },
    {
      name: 'concat with no arguments is a copy',
      code: 'let a = []; for (const x of xs) { a = a.concat(); }',
    },
    {
      name: 'an optional call',
      code: 'let a = []; for (const x of xs) { a = a.concat?.(x); }',
    },
    {
      name: 'an optional member',
      code: 'let a = []; for (const x of xs) { a = a?.concat(x); }',
    },
    {
      name: 'another method',
      code: 'let a = []; for (const x of xs) { a = a.slice(x); }',
    },
    {
      name: 'the receiver is another expression',
      code: 'let a = []; for (const x of xs) { a = f().concat(x); }',
    },
    {
      name: 'the receiver is another variable',
      code: 'let a = []; let b = []; for (const x of xs) { a = b.concat(x); }',
    },
    {
      name: 'the assignment is inside a callback, a function boundary',
      code: 'let a = []; for (const x of xs) { run(() => { a = a.concat(x); }); }',
    },
    {
      name: 'a redeclared var has two definitions',
      code: 'var a = []; var a = []; for (const x of xs) { a = a.concat(x); }',
    },
    {
      name: 'an imported binding',
      code: "import { a } from 'm'; for (const x of xs) { a = a.concat(x); }",
    },
    {
      name: 'a global variable',
      code: 'for (const x of xs) { a = a.concat(x); }',
    },
  ],
  invalid: [
    {
      name: 'for-of loop',
      code: 'let a = []; for (const x of xs) { a = a.concat(x); }',
      errors: err,
    },
    {
      name: 'for-in loop',
      code: 'var a = []; for (const k in o) { a = a.concat(k); }',
      errors: err,
    },
    {
      name: 'for loop',
      code: 'let a = []; for (let i = 0; i < n; i++) { a = a.concat([i]); }',
      errors: err,
    },
    {
      name: 'while loop',
      code: 'let a = []; while (more()) { a = a.concat(next()); }',
      errors: err,
    },
    {
      name: 'do-while loop',
      code: 'let a = []; do { a = a.concat(next()); } while (more());',
      errors: err,
    },
    {
      name: 'the initialiser is the for header itself',
      code: 'for (let a = [], i = 0; i < n; i++) { a = a.concat(i); }',
      errors: err,
    },
    {
      name: 'type assertions around the pieces',
      code: 'let a = [] as number[]; for (const x of xs) { a = (a as number[]).concat(x) as number[]; }',
      errors: err,
    },
    {
      name: 'an inner loop over an array declared in the outer loop',
      code: 'for (const g of gs) { let a = []; for (const x of g) { a = a.concat(x); } use(a); }',
      errors: err,
    },
    {
      name: 'a nested loop reports the accumulator on every pass',
      code: 'let a = []; for (const g of gs) { for (const x of g) { a = a.concat(x); } }',
      errors: err,
    },
    {
      name: 'several arguments',
      code: 'let a = []; for (const x of xs) { a = a.concat(x, y); }',
      errors: err,
    },
    {
      name: 'inside a function with its own loop',
      code: 'function f(xs) { let a = []; for (const x of xs) { a = a.concat(x); } return a; }',
      errors: err,
    },
  ],
});
