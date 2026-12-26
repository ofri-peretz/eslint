/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUselessRecursion } from '../../rules/maintainability/no-useless-recursion';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2024,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { globalReturn: true } },
  },
});

ruleTester.run('no-useless-recursion', noUselessRecursion, {
  valid: [
    {
      name: 'a loop',
      code: 'function f(n) { while (n > 0) n--; return n; }',
    },
    {
      name: 'a bare return',
      code: 'function f() { return; }',
    },
    {
      name: 'a return of a non-call',
      code: 'function f(n) { return n; }',
    },
    {
      name: 'the call is part of a larger expression (not a tail call)',
      code: 'function f(n) { return n * f(n - 1); }',
    },
    {
      name: 'the call is awaited',
      code: 'async function f(n) { return await f(n - 1); }',
    },
    {
      name: 'a member callee',
      code: 'function f(n) { return this.f(n - 1); }',
    },
    {
      name: 'a string subscript callee',
      code: "function f(n) { return this['f'](n - 1); }",
    },
    {
      name: 'a call to another function',
      code: 'function f(n) { return g(n); }',
    },
    {
      name: 'an optional call',
      code: 'function f(n) { return f?.(n - 1); }',
    },
    {
      name: 'an arrow function has no own name',
      code: 'const f = (n) => { return f(n - 1); };',
    },
    {
      name: 'an anonymous function expression',
      code: 'const f = function (n) { return f(n - 1); };',
    },
    {
      name: 'a method with the same name as a global function',
      code: 'function f() {} const o = { f(n) { return f(n - 1); } };',
    },
    {
      name: 'a class method',
      code: 'function f() {} class A { f(n) { return f(n - 1); } }',
    },
    {
      name: 'a generator',
      code: 'function* f(n) { return f(n - 1); }',
    },
    {
      name: 'a shadowing parameter with the same name',
      code: 'function f(f) { return f(1); }',
    },
    {
      name: 'a shadowing local with the same name',
      code: 'function f(n) { const f = (x) => x; return f(n); }',
    },
    {
      name: 'a named function expression whose name is shadowed outside',
      code: 'function f() {} const g = function h(n) { return f(n); };',
    },
    {
      name: 'an undeclared callee',
      code: 'const g = function h(n) { return missing(n); };',
    },
    {
      name: 'a return inside try (finally must run per call)',
      code: 'function f(n) { try { return f(n - 1); } finally { done(); } }',
    },
    {
      name: 'a return inside catch',
      code: 'function f(n) { try { risky(); } catch { return f(n - 1); } }',
    },
    {
      name: 'a return after a using declaration',
      code: 'function f(n) { using r = open(); return f(n - 1); }',
    },
    {
      name: 'a return after an await using declaration in an outer block',
      code: 'async function f(n) { await using r = open(); if (n) { return f(n - 1); } }',
    },
    {
      name: 'a return inside a for-of with a using header',
      code: 'function f(n) { for (using r of items) { return f(n - 1); } }',
    },
    {
      name: 'a return inside a for with a using header',
      code: 'function f(n) { for (using r = open(); ; ) { return f(n - 1); } }',
    },
    {
      name: 'a nested function returns the outer name',
      code: 'function f(n) { return () => { return f(n); }; }',
    },
    {
      name: 'a top-level return outside any function',
      code: 'return f(1);',
    },
  ],
  invalid: [
    {
      name: 'a function declaration',
      code: 'function gcd(a, b) { if (b === 0) return a; return gcd(b, a % b); }',
      errors: [
        { messageId: 'uselessRecursion', line: 1, column: 52, endColumn: 55 },
      ],
    },
    {
      name: 'an async function declaration',
      code: 'async function f(n) { return f(n - 1); }',
      errors: [{ messageId: 'uselessRecursion' }],
    },
    {
      name: 'a named function expression',
      code: 'const g = function h(n) { return h(n - 1); };',
      errors: [{ messageId: 'uselessRecursion' }],
    },
    {
      name: 'a nested block and condition',
      code: 'function f(n) { if (n) { return f(n - 1); } return 0; }',
      errors: [{ messageId: 'uselessRecursion' }],
    },
    {
      name: 'a call wrapped in a non-null assertion and a type assertion',
      code: 'function f(n: number): number { return (f(n - 1) as number)!; }',
      errors: [{ messageId: 'uselessRecursion' }],
    },
    {
      name: 'a for loop with an ordinary declaration header',
      code: 'function f(n) { for (let i = 0; i < 1; i++) { return f(n - 1); } }',
      errors: [{ messageId: 'uselessRecursion' }],
    },
    {
      name: 'a for-of loop with an ordinary declaration header',
      code: 'function f(n) { for (const x of xs) { return f(x); } }',
      errors: [{ messageId: 'uselessRecursion' }],
    },
    {
      name: 'a for-of loop with an assignment target header',
      code: 'function f(n) { let x; for (x of xs) { return f(x); } }',
      errors: [{ messageId: 'uselessRecursion' }],
    },
    {
      name: 'a for loop without an init',
      code: 'function f(n) { for (;;) { return f(n - 1); } }',
      errors: [{ messageId: 'uselessRecursion' }],
    },
    {
      name: 'a return after ordinary declarations',
      code: 'function f(n) { const a = 1; let b = 2; var c = 3; return f(a + b + c); }',
      errors: [{ messageId: 'uselessRecursion' }],
    },
    {
      name: 'a return after an earlier non-declaration statement',
      code: 'function f(n) { log(n); return f(n - 1); }',
      errors: [{ messageId: 'uselessRecursion' }],
    },
    {
      name: 'a using declaration in a sibling function does not matter',
      code: 'function g() { using r = open(); } function f(n) { return f(n - 1); }',
      errors: [{ messageId: 'uselessRecursion' }],
    },
    {
      name: 'a side effect in the arguments is kept by the author',
      code: 'function f(n) { return f(next()); }',
      errors: [{ messageId: 'uselessRecursion' }],
    },
  ],
});
