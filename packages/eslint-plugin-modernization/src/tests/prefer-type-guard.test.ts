import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferTypeGuard } from '../rules/prefer-type-guard';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('prefer-type-guard', preferTypeGuard, {
  valid: [
    {
      name: 'computed non-isArray',
      code: "function f(x: unknown): boolean { return Array['of'](x) }",
    },
    {
      name: 'already a predicate',
      code: "function isStr(x: unknown): x is string { return typeof x === 'string'; }",
    },
    {
      name: 'arrow predicate',
      code: "const isStr = (x: unknown): x is string => typeof x === 'string';",
    },
    {
      name: 'no return type annotation',
      code: "const isStr = (x: unknown) => typeof x === 'string';",
    },
    {
      name: 'returns something other than boolean',
      code: "function f(x: unknown): number { return typeof x === 'string' ? 1 : 0; }",
    },
    {
      name: 'a compound test is not decided',
      code: "function f(x: unknown): boolean { return typeof x === 'object' && x !== null; }",
    },
    {
      name: 'a test of something that is not a parameter',
      code: "function f(x: unknown): boolean { return typeof y === 'string'; }",
    },
    {
      name: 'a test of a property',
      code: "function f(x: { a: unknown }): boolean { return typeof x.a === 'string'; }",
    },
    {
      name: 'an unknown typeof result',
      code: "function f(x: unknown): boolean { return typeof x === 'str'; }",
    },
    {
      name: 'a negated test',
      code: "function f(x: unknown): boolean { return typeof x !== 'string'; }",
    },
    {
      name: 'more than a return',
      code: "function f(x: unknown): boolean { log(x); return typeof x === 'string'; }",
    },
    {
      name: 'optional parameter',
      code: "function f(x?: unknown): boolean { return typeof x === 'string'; }",
    },
    {
      name: 'destructured parameter',
      code: "function f({ x }: { x: unknown }): boolean { return typeof x === 'string'; }",
    },
    {
      name: 'a local Array is not the built-in',
      code: 'function f(Array: { isArray(v: unknown): boolean }, x: unknown): boolean { return Array.isArray(x); }',
    },
    {
      name: 'async functions return a promise',
      code: "async function f(x: unknown): boolean { return typeof x === 'string'; }",
    },
    {
      name: 'a comparison of two values',
      code: 'function f(a: unknown, b: unknown): boolean { return a === b; }',
    },
    {
      name: 'negated operand is not typeof',
      code: "function f(x: unknown): boolean { return -x === 'string'; }",
    },
    {
      name: 'void operand is not typeof',
      code: "function f(x: unknown): boolean { return void x === 'string'; }",
    },
    {
      name: 'optional-called isArray',
      code: 'function f(x: unknown): boolean { return Array.isArray?.(x); }',
    },
    {
      name: 'optional Array member',
      code: 'function f(x: unknown): boolean { return Array?.isArray(x); }',
    },
    {
      name: 'isArray with no argument',
      code: 'function f(x: unknown): boolean { return Array.isArray(); }',
    },
    {
      name: 'isArray with two arguments',
      code: 'function f(x: unknown): boolean { return Array.isArray(x, y); }',
    },
    {
      name: 'plain isArray function',
      code: 'function f(x: unknown): boolean { return isArray(x); }',
    },
    {
      name: 'computed isArray',
      code: 'function f(x: unknown): boolean { return Array[isArray](x); }',
    },
    {
      name: 'another namespace',
      code: 'function f(x: unknown): boolean { return Foo.isArray(x); }',
    },
    {
      name: 'another Array method',
      code: 'function f(x: unknown): boolean { return Array.of(x); }',
    },
    {
      name: 'private isArray',
      code: 'class A { #isArray; m(x: unknown): boolean { return Array.#isArray(x); } }',
    },
    {
      name: 'statement after the return',
      code: "function f(x: unknown): boolean { return typeof x === 'string'; log(); }",
    },
    {
      name: 'throw instead of return',
      code: "function f(x: unknown): boolean { throw typeof x === 'string'; }",
    },
    { name: 'empty body', code: 'function f(x: unknown): boolean {  }' },
    {
      name: 'bare return',
      code: 'function f(x: unknown): boolean { return; }',
    },
    {
      name: 'untested return with a destructured parameter',
      code: 'function f({ x }: { x: unknown }): boolean { return a === b; }',
    },
  ],
  invalid: [
    {
      name: 'typeof in a declaration',
      code: "function isStr(x: unknown): boolean { return typeof x === 'string'; }",
      errors: [{ messageId: 'preferTypeGuard', data: { param: 'x' } }],
    },
    {
      name: 'typeof in an arrow',
      code: "const isNum = (x: unknown): boolean => typeof x === 'number';",
      errors: [{ messageId: 'preferTypeGuard' }],
    },
    {
      name: 'typeof on the right, loose equality',
      code: "const f = (v: unknown): boolean => 'function' == typeof v;",
      errors: [{ messageId: 'preferTypeGuard', data: { param: 'v' } }],
    },
    {
      name: 'function expression',
      code: "const f = function (v: unknown): boolean { return typeof v === 'bigint'; };",
      errors: [{ messageId: 'preferTypeGuard' }],
    },
    {
      name: 'instanceof',
      code: 'const isErr = (e: unknown): boolean => e instanceof Error;',
      errors: [{ messageId: 'preferTypeGuard', data: { param: 'e' } }],
    },
    {
      name: 'Array.isArray',
      code: 'function isList(v: unknown): boolean { return Array.isArray(v); }',
      errors: [{ messageId: 'preferTypeGuard' }],
    },
    {
      name: 'the tested parameter is not the first',
      code: "function f(a: string, b: unknown): boolean { return typeof b === 'string'; }",
      errors: [{ messageId: 'preferTypeGuard', data: { param: 'b' } }],
    },
    {
      name: 'a class method',
      code: "class A { is(x: unknown): boolean { return typeof x === 'string'; } }",
      errors: [{ messageId: 'preferTypeGuard' }],
    },
    {
      name: 'exported',
      code: "export const isUndef = (x: unknown): boolean => typeof x === 'undefined';",
      errors: [{ messageId: 'preferTypeGuard' }],
    },
    {
      name: 'computed Array["isArray"]',
      code: "function f(x: unknown): boolean { return Array['isArray'](x); }",
      errors: [{ messageId: 'preferTypeGuard' }],
    },
  ],
});
