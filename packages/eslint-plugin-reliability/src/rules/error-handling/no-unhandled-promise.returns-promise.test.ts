/**
 * A function need not be `async` to produce a promise: one that `return`s
 * `Promise.reject()`, `new Promise(...)` or a `.then(...)` chain hands the
 * caller a promise all the same, and `x().finally(fn)` is a promise chain whatever
 * `x` is. Calling either without awaiting, returning or handling it floats the
 * promise (sonarjs/no-try-promise, promise/catch-or-return).
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnhandledPromise as rule } from './no-unhandled-promise';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const err = [{ messageId: 'unhandledPromise' as const }];

describe('no-unhandled-promise — functions that return a promise', () => {
  ruleTester.run('non-async promise-returning functions', rule, {
    valid: [
      {
        name: 'a function returning a plain value is not a promise producer',
        code: 'function f() { return 1; } export function g() { f(); }',
      },
      {
        name: 'a nested function returns for itself, not for the outer one',
        code: 'function f() { return () => Promise.resolve(1); } export function g() { f(); }',
      },
      {
        name: 'a bare return is not a promise',
        code: 'function f() { return; } export function g() { f(); }',
      },
      {
        name: 'a nested function body is not scanned for the outer return',
        code: 'function f() { const g = () => Promise.resolve(1); void g; return 1; } export function h() { f(); }',
      },
      {
        name: 'the returned-promise call is awaited',
        code: 'function f() { return Promise.reject(); } export async function g() { await f(); }',
      },
      {
        name: 'the returned-promise call has a catch',
        code: 'function f() { return Promise.reject(); } export function g() { f().catch((e) => console.error(e)); }',
      },
      {
        name: 'the returned-promise call is returned',
        code: 'function f() { return Promise.reject(); } export function g() { return f(); }',
      },
      {
        name: 'a .finally with a catch behind it is handled',
        code: 'export function g(x: () => unknown) { x().finally(() => {}).catch((e) => console.error(e)); }',
      },
      {
        name: 'a generator that returns a promise is not a promise producer',
        code: 'function* f() { return Promise.reject(); } export function g() { f(); }',
      },
    ],
    invalid: [
      {
        name: 'a declaration returning Promise.reject, called bare',
        code: 'function f() { return Promise.reject(); } export function g() { f(); }',
        errors: err,
      },
      {
        name: 'a declaration returning new Promise, called bare in a try',
        code: 'function f() { return new Promise((r) => r(1)); } export function g() { try { f(); } catch (e) { console.log(e); } }',
        errors: err,
      },
      {
        name: 'one branch returns a promise, the other throws',
        code: 'function f(c: boolean) { if (c) { return new Promise((r) => r(1)); } throw new Error("x"); } export function g(c: boolean) { f(c); }',
        errors: err,
      },
      {
        name: 'an arrow with an expression body that is a promise',
        code: 'const f = () => Promise.resolve(1); export function g() { f(); }',
        errors: err,
      },
      {
        name: 'a function returning a .then chain',
        code: 'declare const p: Promise<number>; function f() { return p.then((n) => n + 1); } export function g() { f(); }',
        errors: err,
      },
      {
        name: 'a function whose own call has a catch-less then',
        code: 'function f() { return Promise.reject(); } export function g() { f().then(() => {}); }',
        errors: err,
      },
      {
        name: '.finally straight on an unknown call',
        code: 'export function g(x: () => unknown) { x().finally(() => {}); }',
        errors: err,
      },
    ],
  });
});
