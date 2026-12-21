/**
 * A dereference that a dominating test PROVES null or undefined is a certain
 * TypeError, so it is reported without any other evidence the value is nullable:
 *
 *   x == null && x.prop        right of `&&` after a nullish test
 *   x != null || x.prop        right of `||` after a non-null test
 *   if (x === undefined) { x.f() }   consequent of a nullish test (alternate of `!=`)
 *   typeof x === 'undefined'   counts as the nullish test
 *
 * `for (const i of v)` reads through `v` as destructuring does.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noMissingNullChecks } from './no-missing-null-checks';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const err = [{ messageId: 'missingNullCheck' as const }];

describe('no-missing-null-checks — a test that proves the value nullish', () => {
  ruleTester.run('proven nullish', noMissingNullChecks, {
    valid: [
      {
        name: 'non-null test then read on the right of &&',
        code: 'export function f(x: any) { return x != null && x.prop; }',
      },
      {
        name: 'nullish test then read on the right of || is guarded',
        code: 'export function f(x: any) { return x == null || x.prop; }',
      },
      {
        name: 'typeof function check proves nothing nullish',
        code: "export function f(x: any) { if (typeof x === 'function') { x.call(); } }",
      },
      {
        name: 'a write inside the guarded code cancels the proof',
        code: 'export function f(x: any) { if (x == null) { x = {}; x.prop = 1; } }',
      },
      {
        name: 'a different binding is unaffected',
        code: 'export function f(x: any, y: any) { return x == null && y.prop; }',
      },
      {
        name: 'a nested function is its own scope',
        code: 'export function f(x: any) { if (x == null) { return () => x.prop; } }',
      },
      {
        name: 'an update of the value in the branch voids the proof',
        code: 'export function f(x: any) { if (x == null) { x++; return x.prop; } }',
      },
      {
        name: 'an assignment to a member in the branch voids the proof',
        code: 'export function f(x: any) { if (x == null) { x = {}; return x.prop; } }',
      },
      {
        name: 'a member assignment in the branch voids the proof',
        code: 'export function f(x: any) { if (x == null) { x.a = 1; return x.prop; } }',
      },
      {
        name: 'a member update in the branch voids the proof',
        code: 'export function f(x: any) { if (x == null) { x.n++; return x.prop; } }',
      },
      {
        name: 'an or-chain of tests is not a single proof',
        code: 'export function f(x: any, y: any) { if (x === null || y === null || x === undefined) { return 1; } }',
      },
      {
        name: 'an and-test whose else-branch proves nothing',
        code: 'export function f(x: any, y: any) { if (x != null && y) { return 1; } else { return x.prop; } }',
      },
      {
        name: 'for-of over a value with no evidence',
        code: 'export function f(list: any) { for (const i of list) { void i; } }',
      },
      {
        name: 'for-of over an initialised array',
        code: 'export function f() { const xs = [1]; for (const i of xs) { void i; } }',
      },
    ],
    invalid: [
      {
        name: 'a typeof test on a call result keys by its source text',
        code: "export function f(g: any) { return typeof g() === 'undefined' && g().a === 0; }",
        errors: err,
      },
      {
        name: 'a string-subscript test proves the dotted read nullish',
        code: 'export function f(x: any) { return x["prop"] != undefined || x.prop["prop2"] === 0; }',
        errors: err,
      },

      {
        name: 'x == null && x.prop',
        code: 'export function f(x: any) { return x == null && x.prop === 0; }',
        errors: err,
      },
      {
        name: 'null != x || x.prop',
        code: 'export function f(x: any) { return null != x || x.prop === 0; }',
        errors: err,
      },
      {
        name: 'undefined == x && x.prop',
        code: 'export function f(x: any) { return undefined == x && x.prop === 0; }',
        errors: err,
      },
      {
        name: 'a chain member is the proven value',
        code: 'export function f(x: any) { return x.prop != undefined || x.prop.prop2 === 0; }',
        errors: err,
      },
      {
        name: 'read inside the consequent of a === undefined test',
        code: 'export function f(x: any) { if (x === undefined) { x.call(); } }',
        errors: err,
      },
      {
        name: 'read inside the consequent of typeof x === "undefined"',
        code: "export function f(x: any) { if (typeof x === 'undefined') { x.call(); } }",
        errors: err,
      },
      {
        name: 'read in the alternate of a != null test',
        code: 'export function f(x: any) { if (x != null) { return 1; } else { return x.foo; } }',
        errors: err,
      },
      {
        name: 'read in a ternary branch proven nullish',
        code: 'export function f(x: any) { return x === null ? x.foo : 0; }',
        errors: err,
      },
      {
        name: 'for-of over a never-assigned binding',
        code: 'export function f() { let xs: number[] | undefined; for (const i of xs) { void i; } }',
        errors: err,
      },
      {
        name: 'for-of over a null initialiser',
        code: 'export function f() { const xs: number[] | null = null; for (const i of xs) { void i; } }',
        errors: err,
      },
      {
        name: 'an unrelated assignment in the branch keeps the proof alive',
        code: 'export function f(x: any, y: any) { if (x == null) { y.a = 1; y.n++; return x.prop; } }',
        errors: err,
      },
      {
        name: 'the else of an or-chain proves every operand false',
        code: 'export function f(x: any, y: any) { if (x != null || y) { return 1; } else { return x.prop; } }',
        errors: err,
      },
    ],
  });
});
