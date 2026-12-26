import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { tooManyBreakOrContinueInLoop } from './too-many-break-or-continue-in-loop';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run(
  'too-many-break-or-continue-in-loop',
  tooManyBreakOrContinueInLoop,
  {
    valid: [
      { name: 'accepts: one break', code: 'for (;;) { break; }' },
      {
        name: 'accepts: a switch owns its breaks',
        code: 'for (;;) { switch (a) { case 1: break; case 2: break; } }',
      },
      {
        name: 'accepts: one jump in each nested loop',
        code: 'for (;;) { for (;;) { break; } continue; }',
      },
      {
        name: 'accepts: a raised limit',
        code: 'for (;;) { if (a) break; continue; }',
        options: [{ max: 2 }],
      },
      {
        name: 'accepts: jumps to an outer block label',
        code: 'a: { break a; }',
      },
      {
        name: "accepts: a jump inside a function declaration is not the loop's",
        code: 'for (;;) { function f() { break; } break; }',
      },
      {
        name: "accepts: a jump inside a function expression is not the loop's",
        code: 'for (;;) { g(function () { break; }); break; }',
      },
      {
        name: "accepts: a jump inside a arrow is not the loop's",
        code: 'for (;;) { g(() => { break; }); break; }',
      },
    ],
    invalid: [
      {
        name: 'reports: two jumps in a for loop (ForStatement)',
        code: 'for (;;) { if (a) break; continue; }',
        errors: [{ messageId: 'tooMany' }],
      },
      {
        name: 'reports: two jumps in a for-in loop (ForInStatement)',
        code: 'for (k in o) { if (a) break; continue; }',
        errors: [{ messageId: 'tooMany' }],
      },
      {
        name: 'reports: two jumps in a for-of loop (ForOfStatement)',
        code: 'for (k of o) { if (a) break; continue; }',
        errors: [{ messageId: 'tooMany' }],
      },
      {
        name: 'reports: two jumps in a while loop (WhileStatement)',
        code: 'while (a) { if (a) break; continue; }',
        errors: [{ messageId: 'tooMany' }],
      },
      {
        name: 'reports: two jumps in a do-while loop (DoWhileStatement)',
        code: 'do { if (a) break; continue; } while (a);',
        errors: [{ messageId: 'tooMany' }],
      },
      {
        name: 'reports: continues inside a switch count for the loop',
        code: 'for (;;) { switch (a) { case 1: continue; case 2: continue; } }',
        errors: [{ messageId: 'tooMany' }],
      },
      {
        name: 'reports: a labelled jump counts on the labelled loop',
        code: 'a: for (;;) { for (;;) { break a; } continue a; }',
        errors: [{ messageId: 'tooMany' }],
      },
      {
        name: 'reports: any jump when max is zero',
        code: 'for (;;) { break; }',
        options: [{ max: 0 }],
        errors: [{ messageId: 'tooMany' }],
      },
    ],
  },
);
