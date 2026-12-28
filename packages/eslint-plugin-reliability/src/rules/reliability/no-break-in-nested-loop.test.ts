/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noBreakInNestedLoop } from './no-break-in-nested-loop';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2024,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

ruleTester.run('no-break-in-nested-loop', noBreakInNestedLoop, {
  valid: [
    { name: 'allows: for (;;) { break; }', code: 'for (;;) { break; }' },
    {
      name: 'allows: while (x) { continue; }',
      code: 'while (x) { continue; }',
    },
    {
      name: 'allows: for (const a of b) { for (const c of a) { continue; } }',
      code: 'for (const a of b) { for (const c of a) { continue; } }',
    },
    {
      name: 'allows: outer: for (;;) { for (;;) { break outer; } }',
      code: 'outer: for (;;) { for (;;) { break outer; } }',
    },
    {
      name: 'allows: switch (v) { case 1: break; }',
      code: 'switch (v) { case 1: break; }',
    },
    {
      name: 'allows: switch (v) { case 1: for (;;) { break; } }',
      code: 'switch (v) { case 1: for (;;) { break; } }',
    },
    {
      name: 'allows: for (;;) { function f() { for (;;) { break; } } }',
      code: 'for (;;) { function f() { for (;;) { break; } } }',
    },
    {
      name: 'allows: for (;;) { switch (v) { case 1: continue; } }',
      code: 'for (;;) { switch (v) { case 1: continue; } }',
    },
  ],
  invalid: [
    {
      name: 'reports: for (const a of b) { for (const c of a) { break; } }',
      code: 'for (const a of b) { for (const c of a) { break; } }',
      errors: [{ messageId: 'nestedJump' }],
    },
    {
      name: 'reports: for (;;) { switch (v) { case 1: break; } }',
      code: 'for (;;) { switch (v) { case 1: break; } }',
      errors: [{ messageId: 'nestedJump' }],
    },
    {
      name: 'reports: do { while (x) { break; } } while (y);',
      code: 'do { while (x) { break; } } while (y);',
      errors: [{ messageId: 'nestedJump' }],
    },
    {
      name: 'reports: for (const a of b) { for (const c of a) { continue; } }',
      code: 'for (const a of b) { for (const c of a) { continue; } }',
      options: [{ checkContinue: true }],
      errors: [{ messageId: 'nestedJump' }],
    },
    {
      name: 'reports: for (k in o) { switch (v) { case 1: continue; } }',
      code: 'for (k in o) { switch (v) { case 1: continue; } }',
      options: [{ checkContinue: true }],
      errors: [{ messageId: 'switchContinue' }],
    },
  ],
});
