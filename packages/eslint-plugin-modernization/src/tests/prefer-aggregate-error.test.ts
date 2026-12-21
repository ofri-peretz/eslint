import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferAggregateError } from '../rules/prefer-aggregate-error';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('prefer-aggregate-error', preferAggregateError, {
  valid: [
    {
      name: 'computed non-length key',
      code: 'const errors: Error[] = []; if (errors["size"] > 0) { throw new Error("x"); }',
    },
    {
      name: 'already AggregateError',
      code: 'const errors: Error[] = []; if (errors.length > 0) { throw new AggregateError(errors, "x"); }',
    },
    {
      name: 'untyped array',
      code: 'const errors = []; if (errors.length > 0) { throw new Error("x"); }',
    },
    {
      name: 'array of strings',
      code: 'const names: string[] = []; if (names.length > 0) { throw new Error("x"); }',
    },
    {
      name: 'an else branch',
      code: 'const e: Error[] = []; if (e.length > 0) { throw new Error("x"); } else { go(); }',
    },
    {
      name: 'more than a throw in the block',
      code: 'const e: Error[] = []; if (e.length > 0) { log(e); throw new Error("x"); }',
    },
    {
      name: 'empty check',
      code: 'const e: Error[] = []; if (e.length === 0) { throw new Error("x"); }',
    },
    {
      name: 'custom error subclass needs types',
      code: 'class MyErr extends Error {} const e: MyErr[] = []; if (e.length > 0) { throw new Error("x"); }',
    },
    {
      name: 'shadowed Error',
      code: 'class Error {} const e: Error[] = []; if (e.length > 0) { throw new Error("x"); }',
    },
    {
      name: 'spread arguments',
      code: 'const e: Error[] = []; if (e.length > 0) { throw new Error(...a); }',
    },
    {
      name: 'throws something else',
      code: 'const e: Error[] = []; if (e.length > 0) { throw e[0]; }',
    },
    {
      name: 'single statement that is not a throw',
      code: 'const e: Error[] = []; if (e.length > 0) { log(e); }',
    },
    {
      name: 'undeclared array',
      code: 'if (errs.length > 0) { throw new Error("x"); }',
    },
    {
      name: 'union element type',
      code: 'const e: (Error | string)[] = []; if (e.length > 0) { throw new Error("x"); }',
    },
    {
      name: 'a non-array generic',
      code: 'const e: Set<Error> = new Set(); if (e.length > 0) { throw new Error("x"); }',
    },
    {
      name: 'shadowed Array',
      code: 'class Array<T> {} const e: Array<Error> = []; if (e.length > 0) { throw new Error("x"); }',
    },
    {
      name: 'comparison between two non-length operands',
      code: 'const e: Error[] = []; if (a < b) { throw new Error("x"); }',
    },
    {
      name: 'reversed comparison that means empty',
      code: 'const e: Error[] = []; if (0 > e.length) { throw new Error("x"); }',
    },
    {
      name: 'string length is not an array',
      code: "const s: string = ''; if (s.length > 0) { throw new Error('x'); }",
    },
    {
      name: 'bare Array has no element type',
      code: 'const e: Array = []; if (e.length > 0) { throw new Error("x"); }',
    },
    {
      name: 'Array of strings',
      code: 'const e: Array<string> = []; if (e.length > 0) { throw new Error("x"); }',
    },
    {
      name: 'Array with two type arguments',
      code: 'const e: Array<Error, Error> = []; if (e.length > 0) { throw new Error("x"); }',
    },
    {
      name: 'length compared with another number',
      code: 'const e: Error[] = []; if (e.length > 5) { throw new Error("x"); }',
    },
    {
      name: 'length >= 2 is not the non-empty check',
      code: 'const e: Error[] = []; if (e.length >= 2) { throw new Error("x"); }',
    },
    {
      name: 'length < 1 means empty',
      code: 'const e: Error[] = []; if (e.length < 1) { throw new Error("x"); }',
    },
    {
      name: '1 > length',
      code: 'const e: Error[] = []; if (1 > e.length) { throw new Error("x"); }',
    },
    {
      name: '1 < length',
      code: 'const e: Error[] = []; if (1 < e.length) { throw new Error("x"); }',
    },
    {
      name: 'size is not length',
      code: 'const e: Error[] = []; if (e.size > 0) { throw new Error("x"); }',
    },
    {
      name: 'private length is not length',
      code: 'class A { #length = 0; m(e: Error[]) { if (e.#length > 0) { throw new Error("x"); } } }',
    },
    {
      name: 'a throw followed by more statements',
      code: 'const e: Error[] = []; if (e.length > 0) { throw new Error("x"); cleanup(); }',
    },
    {
      name: 'three Error arguments',
      code: 'const e: Error[] = []; if (e.length > 0) { throw new Error("x", { cause }, extra); }',
    },
    {
      name: 'shadowed AggregateError',
      code: 'class AggregateError {} const e: Error[] = []; if (e.length > 0) { throw new Error("x"); }',
    },
    {
      name: 'shadowed Error thrown with a built-in typed array',
      code: 'class Error {} const e: TypeError[] = []; if (e.length > 0) { throw new Error("x"); }',
    },
  ],
  invalid: [
    {
      name: 'length > 0',
      code: 'const errors: Error[] = []; if (errors.length > 0) { throw new Error("Validation failed."); }',
      output:
        'const errors: Error[] = []; if (errors.length > 0) { throw new AggregateError(errors, "Validation failed."); }',
      errors: [{ messageId: 'preferAggregateError' }],
    },
    {
      name: 'subclass type, !== 0, options kept, no braces',
      code: 'const errs: TypeError[] = []; if (errs.length !== 0) throw new Error("x", { cause });',
      output:
        'const errs: TypeError[] = []; if (errs.length !== 0) throw new AggregateError(errs, "x", { cause });',
      errors: [{ messageId: 'preferAggregateError' }],
    },
    {
      name: 'Array<Error> and bare length',
      code: 'const list: Array<Error> = []; if (list.length) { throw new Error("x"); }',
      output:
        'const list: Array<Error> = []; if (list.length) { throw new AggregateError(list, "x"); }',
      errors: [{ messageId: 'preferAggregateError' }],
    },
    {
      name: 'parameter, >= 1, no message',
      code: 'function f(xs: readonly RangeError[]) { if (xs.length >= 1) { throw new Error(); } }',
      output:
        'function f(xs: readonly RangeError[]) { if (xs.length >= 1) { throw new AggregateError(xs); } }',
      errors: [{ messageId: 'preferAggregateError' }],
    },
    {
      name: '0 < length',
      code: 'const e: Error[] = []; if (0 < e.length) { throw new Error("x"); }',
      output:
        'const e: Error[] = []; if (0 < e.length) { throw new AggregateError(e, "x"); }',
      errors: [{ messageId: 'preferAggregateError' }],
    },
    {
      name: 'ReadonlyArray<Error>, != 0',
      code: 'const e: ReadonlyArray<Error> = []; if (e.length != 0) { throw new Error("x"); }',
      output:
        'const e: ReadonlyArray<Error> = []; if (e.length != 0) { throw new AggregateError(e, "x"); }',
      errors: [{ messageId: 'preferAggregateError' }],
    },
    {
      name: '0 !== length',
      code: 'const e: Error[] = []; if (0 !== e.length) { throw new Error("x"); }',
      output:
        'const e: Error[] = []; if (0 !== e.length) { throw new AggregateError(e, "x"); }',
      errors: [{ messageId: 'preferAggregateError' }],
    },
    {
      name: '1 <= length',
      code: 'const e: Error[] = []; if (1 <= e.length) { throw new Error("x"); }',
      output:
        'const e: Error[] = []; if (1 <= e.length) { throw new AggregateError(e, "x"); }',
      errors: [{ messageId: 'preferAggregateError' }],
    },
    {
      name: '0 != length',
      code: 'const e: Error[] = []; if (0 != e.length) { throw new Error("x"); }',
      output:
        'const e: Error[] = []; if (0 != e.length) { throw new AggregateError(e, "x"); }',
      errors: [{ messageId: 'preferAggregateError' }],
    },
    {
      name: 'length >= 1',
      code: 'const e: Error[] = []; if (e.length >= 1) { throw new Error("x"); }',
      output:
        'const e: Error[] = []; if (e.length >= 1) { throw new AggregateError(e, "x"); }',
      errors: [{ messageId: 'preferAggregateError' }],
    },
    {
      name: 'array declared in an outer scope',
      code: 'const e: Error[] = []; function f() { if (e.length > 0) { throw new Error("x"); } }',
      output:
        'const e: Error[] = []; function f() { if (e.length > 0) { throw new AggregateError(e, "x"); } }',
      errors: [{ messageId: 'preferAggregateError' }],
    },
    {
      name: 'computed errors["length"]',
      code: 'const errors: Error[] = []; if (errors["length"] > 0) { throw new Error("Validation failed."); }',
      output:
        'const errors: Error[] = []; if (errors["length"] > 0) { throw new AggregateError(errors, "Validation failed."); }',
      errors: [{ messageId: 'preferAggregateError' }],
    },
  ],
});
