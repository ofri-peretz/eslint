/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import * as path from 'node:path';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noReturnTypeAny } from './no-return-type-any';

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

ruleTester.run('no-return-type-any', noReturnTypeAny, {
  valid: [
    {
      name: 'allows a precise number return annotation',
      code: 'function f(): number { return 1; }',
    },
    {
      name: 'allows any on a function returning two different types',
      code: "function f(a: boolean): any { if (a) return 1; return ''; }",
    },
    {
      name: 'allows any on a function returning an object',
      code: 'function f(o: object): any { return o; }',
    },
    {
      name: 'allows any on a function with no return',
      code: 'function f(): any {}',
    },
    {
      name: 'allows any on an arrow function',
      code: 'const f = (): any => 1;',
    },
    {
      name: 'allows any on a function with a bare return',
      code: 'function f(a: boolean): any { if (a) return; return 1; }',
    },
  ],
  invalid: [
    {
      name: 'reports any on a function returning a number',
      code: 'function f(): any { return 1; }',
      errors: [{ messageId: 'anyReturn' }],
    },
    {
      name: 'reports any on a function whose returns are all strings',
      code: "function f(a: boolean): any { if (a) return 'a'; return 'b'; }",
      errors: [{ messageId: 'anyReturn' }],
    },
    {
      name: 'reports any on a function with two numeric returns',
      code: 'function f(): any { return 1; return 2; }',
      errors: [{ messageId: 'anyReturn' }],
    },
  ],
});
