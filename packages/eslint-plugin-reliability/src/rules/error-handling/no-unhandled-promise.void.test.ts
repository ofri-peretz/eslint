/**
 * `void expr` is the explicit way to say "I meant to drop this promise", so the rule
 * leaves it alone by default (`ignoreVoidExpressions` defaults to `true`). A bare
 * floating call, and `void` once the option is turned off, still report.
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

describe('no-unhandled-promise — void (reliability)', () => {
  ruleTester.run('explicit void is a deliberate discard', rule, {
    valid: [
      {
        name: 'void on a call to a local async function',
        code: 'async function work() { return 1; } export function f() { void work(); }',
      },
      {
        name: 'void on fetch',
        code: 'export function f(url: string) { void fetch(url); }',
      },
    ],
    invalid: [
      {
        name: 'true positive: the same call without void still reports',
        code: 'async function work() { return 1; } export function f() { work(); }',
        errors: [{ messageId: 'unhandledPromise' as const }],
      },
      {
        name: 'true positive: void reports again when the option is off',
        code: 'async function work() { return 1; } export function f() { void work(); }',
        options: [{ ignoreVoidExpressions: false }],
        errors: [{ messageId: 'unhandledPromise' as const }],
      },
    ],
  });
});
