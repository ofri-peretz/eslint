/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferDirectBooleanReturn } from '../../rules/maintainability/prefer-direct-boolean-return';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('prefer-direct-boolean-return', preferDirectBooleanReturn, {
  valid: [
    {
      name: 'both branches return the same literal',
      code: 'function f() { if (c) return true; return true; }',
    },
    {
      name: 'one branch returns a non-literal',
      code: 'function f() { if (c) return true; return other(); }',
    },
    {
      name: 'the then branch does more than return',
      code: 'function f() { if (c) { log(); return true; } return false; }',
    },
    {
      name: 'an else-if chain carries several conditions',
      code: 'function f() { if (a) return true; else if (b) return false; return true; }',
    },
    {
      name: 'the last link of an else if chain',
      code: 'function f() { if (z) { return x; } else if (c) { return false; } else { return true; } }',
    },
    {
      name: 'nothing follows the if',
      code: 'function f() { if (c) return true; }',
    },
    {
      name: 'the if is the body of a loop, not in a block',
      code: 'function f() { for (;;) if (c) return true; return false; }',
    },
    {
      name: 'a returned string literal',
      code: "function f() { if (c) return 'y'; return 'n'; }",
    },
  ],
  invalid: [
    {
      name: 'the pair as consecutive statements of a switch case',
      code: 'function f(k, c) { switch (k) { case 1: if (c) return true; return false; } }',
      errors: [{ messageId: 'directBooleanReturn', data: { negate: '' } }],
    },
    {
      name: 'if returns true, the next statement returns false',
      code: 'function f() { if (c) return true; return false; }',
      errors: [{ messageId: 'directBooleanReturn', data: { negate: '' } }],
    },
    {
      name: 'braced branches with an else, inverted',
      code: 'function f() { if (c) { return false; } else { return true; } }',
      errors: [{ messageId: 'directBooleanReturn', data: { negate: '!' } }],
    },
    {
      name: 'an arrow body block',
      code: 'const f = (x) => { if (x > 1) { return true; } return false; };',
      errors: [{ messageId: 'directBooleanReturn' }],
    },
  ],
});
