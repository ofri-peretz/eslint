/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noRedundantJump } from '../../rules/maintainability/no-redundant-jump';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-redundant-jump', noRedundantJump, {
  valid: [
    { name: 'a return with a value', code: 'function f() { go(); return 1; }' },
    {
      name: 'an early return before more code',
      code: 'function f() { if (a) return; go(); }',
    },
    {
      name: 'a return inside a loop exits early',
      code: 'function f() { for (const x of xs) { return; } }',
    },
    {
      name: 'a continue before more of the loop body',
      code: 'for (const x of xs) { if (x) continue; go(x); }',
    },
    {
      name: 'a labelled continue targets another loop',
      code: 'outer: for (;;) { for (;;) { continue outer; } }',
    },
    {
      name: 'a return in a switch case',
      code: 'function f(k) { switch (k) { case 1: return; } }',
    },
    {
      name: 'a return in a try block',
      code: 'function f() { try { go(); return; } finally { done(); } }',
    },
    {
      name: 'an arm return is not last when code follows the if',
      code: 'function f() { if (a) { return; } else { go(); } stop(); }',
    },
    {
      name: 'a break is not a redundant jump',
      code: 'function f() { while (a) { if (b) break; } }',
    },
  ],
  invalid: [
    {
      name: 'a bare return closing a function',
      code: 'function f() { go(); return; }',
      errors: [
        {
          messageId: 'redundantJump',
          data: { keyword: 'return', scope: 'function' },
        },
      ],
    },
    {
      name: 'a bare continue closing a loop body',
      code: 'for (const x of xs) { go(x); continue; }',
      errors: [
        {
          messageId: 'redundantJump',
          data: { keyword: 'continue', scope: 'loop body' },
        },
      ],
    },
    {
      name: 'the tail through both arms of a trailing if',
      code: 'const f = () => { if (a) { go(); return; } else return; };',
      errors: [{ messageId: 'redundantJump' }, { messageId: 'redundantJump' }],
    },
    {
      name: 'a continue as the brace-less body of an if that ends the loop',
      code: 'while (a) { step(); if (b) continue; }',
      errors: [{ messageId: 'redundantJump' }],
    },
    {
      name: 'a loop body that is only continue',
      code: 'do continue; while (a);',
      errors: [{ messageId: 'redundantJump' }],
    },
  ],
});
