/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import * as path from 'node:path';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noSelectorParameter } from './no-selector-parameter';

RuleTester.afterAll = afterAll;
RuleTester.describe = describe;
// The first case builds a TypeScript program.
RuleTester.it = (title, run) => it(title, run, 120_000);
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      projectService: { allowDefaultProject: ['*.ts*'] },
      tsconfigRootDir: path.resolve(__dirname, '../../../'),
    },
  },
});

ruleTester.run('no-selector-parameter', noSelectorParameter, {
  valid: [
    {
      name: 'silent: a constructor callback',
      code: 'new P((a: boolean) => { if (a) h(); else i(); });',
    },
    {
      name: 'silent: an expression body',
      code: 'const f = (a: boolean) => (a ? h() : i());',
    },
    {
      name: 'silent: a compound condition',
      code: 'function f(a: boolean) { if (a && b) h(); else i(); }',
    },
    {
      name: 'allows a branch on a boolean that is not the whole body',
      code: 'function f(a: boolean) { g(); if (a) h(); else i(); }',
    },
    {
      name: 'allows a boolean guard without an else branch',
      code: 'function f(a: boolean) { if (a) h(); }',
    },
    {
      name: 'allows a string parameter used as the condition',
      code: 'function f(a: string) { if (a) h(); else i(); }',
    },
    {
      name: 'allows a destructured boolean flag',
      code: 'function f({ a }: { a: boolean }) { if (a) h(); else i(); }',
    },
    {
      name: 'allows a boolean flag on a callback passed to a call',
      code: 'on((a: boolean) => { if (a) h(); else i(); });',
    },
    {
      name: 'allows a ternary that only picks between two values',
      code: 'function f(a: boolean) { return a ? 1 : 2; }',
    },
    {
      name: 'allows a branch followed by more work',
      code: 'function f(a: boolean) { if (a) h(); else i(); g(); }',
    },
    {
      name: 'allows a typeof test on a boolean parameter',
      code: 'function f(a: boolean) { if (typeof a) h(); else i(); }',
    },
    {
      name: 'allows a branch on a string beside an unused boolean parameter',
      code: 'function f(a: boolean, b: string) { if (b) h(); else i(); }',
    },
  ],
  invalid: [
    {
      name: 'reports: a ternary statement',
      code: 'function f(a: boolean) { a ? h() : i(); }',
      errors: [{ messageId: 'selector' }],
    },
    {
      name: 'reports a boolean that picks between two if branches',
      code: 'function f(a: boolean) { if (a) h(); else i(); }',
      errors: [{ messageId: 'selector' }],
    },
    {
      name: 'reports a negated boolean default that picks between two calls',
      code: 'function f(a = true) { return !a ? h() : i(); }',
      errors: [{ messageId: 'selector' }],
    },
    {
      name: 'reports an arrow function assigned to a variable',
      code: 'const f = (a: boolean) => { if (a) h(); else i(); };',
      errors: [{ messageId: 'selector' }],
    },
    {
      name: 'reports a ternary where only one branch does work',
      code: 'function f(a: boolean) { return a ? h() : null; }',
      errors: [{ messageId: 'selector' }],
    },
    {
      name: 'reports a parameter typed with a boolean alias',
      code: 'type Flag = boolean; function f(a: Flag) { if (a) h(); else i(); }',
      errors: [{ messageId: 'selector' }],
    },
  ],
});

new RuleTester({ languageOptions: { parser } }).run(
  'no-selector-parameter without type information',
  noSelectorParameter,
  {
    valid: [
      {
        name: 'allows an unannotated parameter without type information',
        code: 'function f(a) { if (a) h(); else i(); }',
      },
      {
        name: 'allows a string annotation without type information',
        code: 'function f(a: string) { if (a) h(); else i(); }',
      },
      {
        name: 'allows a numeric default without type information',
        code: 'function f(a = 1) { if (a) h(); else i(); }',
      },
      {
        name: 'allows a default of unknown value without type information',
        code: 'function f(a = x) { if (a) h(); else i(); }',
      },
    ],
    invalid: [
      {
        name: 'reports a boolean annotation without type information',
        code: 'function f(a: boolean) { if (a) h(); else i(); }',
        errors: [{ messageId: 'selector' }],
      },
      {
        name: 'reports a boolean literal default without type information',
        code: 'function f(a = false) { if (a) h(); else i(); }',
        errors: [{ messageId: 'selector' }],
      },
    ],
  },
);
