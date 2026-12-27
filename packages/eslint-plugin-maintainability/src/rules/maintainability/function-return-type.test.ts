/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import * as path from 'node:path';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { functionReturnType } from './function-return-type';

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

ruleTester.run('function-return-type', functionReturnType, {
  valid: [
    {
      name: 'a returned union-typed value is one return',
      code: 'function f(x: string | number) { return x; }',
    },
    {
      name: 'a bare return adds no type',
      code: 'function f(a: boolean) { if (a) return; return 1; }',
    },
    {
      name: 'two object shapes are one kind',
      code: 'function f(a: boolean) { if (a) return { x: 1 }; return { y: 2 }; }',
    },
    {
      name: 'two function shapes are one kind',
      code: 'function f(a: boolean) { if (a) return () => 1; return (x: number) => x; }',
    },
    {
      name: 'allows two number returns because the type never changes',
      code: 'function f(a: boolean) { if (a) return 1; return 2; }',
    },
    {
      name: 'allows a string beside null because nullish returns are ignored',
      code: "function f(a: boolean) { if (a) return 'x'; return null; }",
    },
    {
      name: 'allows true or a reason string because that is the validator shape',
      code: "function f(a: boolean) { if (a) return true; return 'why'; }",
    },
    {
      name: 'allows mixed returns that a @returns tag documents',
      code: "/** @returns either */ function f(a: boolean) { if (a) return 1; return ''; }",
    },
    {
      name: 'allows a method that returns this on one path and a number on another',
      code: 'class C { f(a: boolean) { if (a) return this; return 1; } }',
    },
    {
      name: 'allows an any-typed return beside a number because any adds no type',
      code: 'function f(a: any) { if (a) return a; return 1; }',
    },
  ],
  invalid: [
    {
      name: 'a function or a number',
      code: 'function f(a: boolean) { if (a) return () => 1; return 1; }',
      errors: [{ messageId: 'mixedReturn' }],
    },
    {
      name: 'an object or a number',
      code: 'function f(a: boolean) { if (a) return { x: 1 }; return 1; }',
      errors: [{ messageId: 'mixedReturn' }],
    },
    {
      name: 'an intersection or a number',
      code: 'function f(a: boolean, x: { p: 1 } & { q: 2 }) { if (a) return x; return 1; }',
      errors: [{ messageId: 'mixedReturn' }],
    },
    {
      name: 'reports a function returning a number or an empty string',
      code: "function f(a: boolean) { if (a) return 1; return ''; }",
      errors: [{ messageId: 'mixedReturn' }],
    },
    {
      name: 'reports an arrow ternary whose branches are a number and a string',
      code: "const f = (a: boolean) => (a ? 1 : 'x');",
      errors: [{ messageId: 'mixedReturn' }],
    },
    {
      name: 'reports mixed returns even when a union return type is annotated',
      code: "function f(a: boolean): string | number[] { if (a) return 'x'; return [1]; }",
      errors: [{ messageId: 'mixedReturn' }],
    },
  ],
});
