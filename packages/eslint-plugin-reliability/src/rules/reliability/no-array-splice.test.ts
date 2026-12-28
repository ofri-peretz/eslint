/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noArraySplice } from './no-array-splice';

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

const typed = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      projectService: { allowDefaultProject: ['*.ts'] },
      tsconfigRootDir: import.meta.dirname,
    },
  },
});

ruleTester.run('no-array-splice', noArraySplice, {
  valid: [
    {
      name: 'a variable filled by a computed method call is not proven to be a fresh array',
      code: 'let v = foo[bar](); v.splice(1, 2);',
    },
    {
      name: 'inserting at the end is a push, left to other rules',
      code: 'let v = []; v.splice(v.length, 0, x);',
    },
    {
      name: 'allows: const r = a.splice(1, 1);',
      code: 'const r = a.splice(1, 1);',
    },
    { name: 'allows: a.splice(1, 1);', code: 'a.splice(1, 1);' },
    {
      name: 'allows: function f(a) { a.splice(1, 1); }',
      code: 'function f(a) { a.splice(1, 1); }',
    },
    {
      name: 'allows: let a = [1]; a.splice(1, 1);',
      code: 'let a = [1]; a.splice(1, 1);',
      languageOptions: {
        sourceType: 'script',
        parserOptions: { sourceType: 'script' },
      },
    },
    {
      name: 'allows: { const a = [1]; a.splice(1, 1); }',
      code: '{ const a = [1]; a.splice(1, 1); }',
    },
    {
      name: 'allows: { let a = [1]; a?.splice(1, 1); }',
      code: '{ let a = [1]; a?.splice(1, 1); }',
    },
    {
      name: 'allows: { let a = [1]; a.splice?.(1, 1); }',
      code: '{ let a = [1]; a.splice?.(1, 1); }',
    },
    {
      name: 'allows: { let a = [1]; a.slice(1, 1); }',
      code: '{ let a = [1]; a.slice(1, 1); }',
    },
    { name: 'allows: this.a.splice(1, 1);', code: 'this.a.splice(1, 1);' },
    {
      name: 'allows: { let a = [1]; a.splice(); }',
      code: '{ let a = [1]; a.splice(); }',
    },
    {
      name: 'allows: { let a = [1]; a.splice(0, 0, x); }',
      code: '{ let a = [1]; a.splice(0, 0, x); }',
    },
    {
      name: 'allows: { let a = [1]; a.splice(0, 1); }',
      code: '{ let a = [1]; a.splice(0, 1); }',
    },
    {
      name: 'allows: { let a = [1]; a.splice(-1, 1); }',
      code: '{ let a = [1]; a.splice(-1, 1); }',
    },
    {
      name: 'allows: export let a = [1]; { a.splice(1, 1); }',
      code: 'export let a = [1]; { a.splice(1, 1); }',
    },
    {
      name: 'allows: { var a = [1]; var a = [2]; a.splice(1, 1); }',
      code: '{ var a = [1]; var a = [2]; a.splice(1, 1); }',
    },
    {
      name: 'allows: { let a = load(); a.splice(1, 1); }',
      code: '{ let a = load(); a.splice(1, 1); }',
    },
    {
      name: 'allows: { let a = q.load(); a.splice(1, 1); }',
      code: '{ let a = q.load(); a.splice(1, 1); }',
    },
    {
      name: 'allows: { let a = new q.List(); a.splice(1, 1); }',
      code: '{ let a = new q.List(); a.splice(1, 1); }',
    },
    {
      name: 'allows: { let a; a.splice(1, 1); }',
      code: '{ let a; a.splice(1, 1); }',
    },
    {
      name: 'allows: { let [a] = [1]; a.splice(1, 1); }',
      code: '{ let [a] = [1]; a.splice(1, 1); }',
    },
    {
      name: 'allows: function f(Array) { let a = Array(2); a.splice(1, 1); }',
      code: 'function f(Array) { let a = Array(2); a.splice(1, 1); }',
    },
    {
      name: 'allows: { let a: [number, number] = [1, 2]; a.splice(1, 1); }',
      code: '{ let a: [number, number] = [1, 2]; a.splice(1, 1); }',
    },
    {
      name: 'allows: { let a = [1]; const b = a; a.splice(1, 1); }',
      code: '{ let a = [1]; const b = a; a.splice(1, 1); }',
    },
    {
      name: 'allows: { let a = [1]; a = other; a.splice(1, 1); }',
      code: '{ let a = [1]; a = other; a.splice(1, 1); }',
    },
    {
      name: 'allows: { let a = [1]; a.forEach(f); a.splice(1, 1); }',
      code: '{ let a = [1]; a.forEach(f); a.splice(1, 1); }',
    },
    {
      name: 'allows: { let a = [1]; a.push(remove()); a.splice(1, 1); }',
      code: '{ let a = [1]; a.push(remove()); a.splice(1, 1); }',
    },
    {
      name: 'allows: { let a = [1]; use(a.pop()); a.splice(1, 1); }',
      code: '{ let a = [1]; use(a.pop()); a.splice(1, 1); }',
    },
    {
      name: 'allows: { let a = [1]; a.sort(cmp); a.splice(1, 1); }',
      code: '{ let a = [1]; a.sort(cmp); a.splice(1, 1); }',
    },
    {
      name: 'allows: { let a = [1]; a.label = 1; a.splice(1, 1); }',
      code: '{ let a = [1]; a.label = 1; a.splice(1, 1); }',
    },
    {
      name: 'allows: { let a = [1]; a[0]++; a.splice(1, 1); }',
      code: '{ let a = [1]; a[0]++; a.splice(1, 1); }',
    },
    {
      name: 'allows: { let a = [1]; delete a[0]; a.splice(1, 1); }',
      code: '{ let a = [1]; delete a[0]; a.splice(1, 1); }',
    },
    {
      name: 'allows: { let a = [1]; use(a[key]); a.splice(1, 1); }',
      code: '{ let a = [1]; use(a[key]); a.splice(1, 1); }',
    },
    {
      name: 'allows: { let a = [1]; for (const v of a) a.splice(1, 1); }',
      code: '{ let a = [1]; for (const v of a) a.splice(1, 1); }',
    },
  ],
  invalid: [
    {
      name: 'reports: { let a = [1]; a["splice"](1, 1); }',
      code: '{ let a = [1]; a["splice"](1, 1); }',
      errors: [{ messageId: 'mutatingSplice' }],
    },
    {
      name: 'reports: { let a = [1]; a.splice(1, 1); }',
      code: '{ let a = [1]; a.splice(1, 1); }',
      errors: [{ messageId: 'mutatingSplice' }],
    },
    {
      name: 'reports: { var a = Array(3); a.splice(1, 2); }',
      code: '{ var a = Array(3); a.splice(1, 2); }',
      errors: [{ messageId: 'mutatingSplice' }],
    },
    {
      name: 'reports: { let a = new Array(3); a.splice(1); }',
      code: '{ let a = new Array(3); a.splice(1); }',
      errors: [{ messageId: 'mutatingSplice' }],
    },
    {
      name: 'reports: { let a = Array.from(x); a.splice(1, 1); }',
      code: '{ let a = Array.from(x); a.splice(1, 1); }',
      errors: [{ messageId: 'mutatingSplice' }],
    },
    {
      name: 'reports: { let a = x.map(f); a.splice(1, 1); }',
      code: '{ let a = x.map(f); a.splice(1, 1); }',
      errors: [{ messageId: 'mutatingSplice' }],
    },
    {
      name: 'reports: { let a: number[] = []; a.splice(1, 1); }',
      code: '{ let a: number[] = []; a.splice(1, 1); }',
      errors: [{ messageId: 'mutatingSplice' }],
    },
    {
      name: 'reports: { let a: Array<number> = []; a.splice(1, 1); }',
      code: '{ let a: Array<number> = []; a.splice(1, 1); }',
      errors: [{ messageId: 'mutatingSplice' }],
    },
    {
      name: 'reports: { let a: string[] = []; (a as string[]).splice(1, 1); }',
      code: '{ let a: string[] = []; (a as string[]).splice(1, 1); }',
      errors: [{ messageId: 'mutatingSplice' }],
    },
    {
      name: 'reports: { let a: string[] = []; a!.splice(1, 1); }',
      code: '{ let a: string[] = []; a!.splice(1, 1); }',
      errors: [{ messageId: 'mutatingSplice' }],
    },
    {
      name: 'reports: { let a = [1] as number[] & { extra?: number }; a.splice(1, 1); }',
      code: '{ let a = [1] as number[] & { extra?: number }; a.splice(1, 1); }',
      filename: 'file.ts',
      errors: [{ messageId: 'mutatingSplice' }],
    },
    {
      name: 'reports: { let a = [1]; a.push(2); use(a.length, a[0], [...a]); a.sort(); a.splice(1, 1); }',
      code: '{ let a = [1]; a.push(2); use(a.length, a[0], [...a]); a.sort(); a.splice(1, 1); }',
      errors: [{ messageId: 'mutatingSplice' }],
    },
  ],
});

typed.run('no-array-splice (typed)', noArraySplice, {
  valid: [
    {
      name: 'allows: { let a = x.map(f) as unknown as [number]; a.splice(1, 1); }',
      code: '{ let a = x.map(f) as unknown as [number]; a.splice(1, 1); }',
      filename: 'file.ts',
    },
  ],
  invalid: [
    {
      name: 'reports: { let a = [1, 2]; a.splice(1, 1); }',
      code: '{ let a = [1, 2]; a.splice(1, 1); }',
      filename: 'file.ts',
      errors: [{ messageId: 'mutatingSplice' }],
    },
  ],
});
