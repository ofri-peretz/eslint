/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noForLoop } from './no-for-loop';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-for-loop', noForLoop, {
  valid: [
    {
      name: 'a loop without a test is not an index loop',
      code: 'for (let i = 0; ; i++) { use(a[i]) }',
    },
    {
      name: 'the array itself being used in the body needs the index loop',
      code: 'for (let i = 0; i < a.length; i++) { use(a) }',
    },
    {
      name: 'a length taken from Number() is not an array',
      code: 'const a = Number(1); for (let i = 0; i < a.length; i++) { use(a[i]) }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i++) { a[i]`x` }',
      code: 'for (let i = 0; i < a.length; i++) { a[i]`x` }',
    },
    {
      name: "allows: let a = 'abc'; for (let i = 0; i < a.length; i++) { use(a[i]) }",
      code: "let a = 'abc'; for (let i = 0; i < a.length; i++) { use(a[i]) }",
    },
    {
      name: 'allows: const a = String(1); for (let i = 0; i < a.length; i++) { use(a[i]) }',
      code: 'const a = String(1); for (let i = 0; i < a.length; i++) { use(a[i]) }',
    },
    {
      name: "allows: const a = '123'.slice(1); for (let i = 0; i < a.length; i++) { use(a[i]) }",
      code: "const a = '123'.slice(1); for (let i = 0; i < a.length; i++) { use(a[i]) }",
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i++) { function get(a) { return a[i] } }',
      code: 'for (let i = 0; i < a.length; i++) { function get(a) { return a[i] } }',
    },
    {
      name: 'allows: for (i = 0; i < a.length; i++) { use(a[i]) }',
      code: 'for (i = 0; i < a.length; i++) { use(a[i]) }',
    },
    { name: 'allows: for (;;) {}', code: 'for (;;) {}' },
    {
      name: 'allows: for (let i = 0; i < a.length; i++) use(a[i]);',
      code: 'for (let i = 0; i < a.length; i++) use(a[i]);',
    },
    {
      name: 'allows: for (let i = 1; i < a.length; i++) { use(a[i]) }',
      code: 'for (let i = 1; i < a.length; i++) { use(a[i]) }',
    },
    {
      name: 'allows: for (let i = 0, j = a.length, k = 0; i < j; i++) { use(a[i]) }',
      code: 'for (let i = 0, j = a.length, k = 0; i < j; i++) { use(a[i]) }',
    },
    {
      name: 'allows: for (let {i} = 0; i < a.length; i++) { use(a[i]) }',
      code: 'for (let {i} = 0; i < a.length; i++) { use(a[i]) }',
    },
    {
      name: 'allows: for (let i = 0; i <= a.length; i++) { use(a[i]) }',
      code: 'for (let i = 0; i <= a.length; i++) { use(a[i]) }',
    },
    {
      name: 'allows: for (let i = 0; k < a.length; i++) { use(a[i]) }',
      code: 'for (let i = 0; k < a.length; i++) { use(a[i]) }',
    },
    {
      name: 'allows: for (let i = 0, j = a.length; i < k; i++) { use(a[i]) }',
      code: 'for (let i = 0, j = a.length; i < k; i++) { use(a[i]) }',
    },
    {
      name: 'allows: for (let i = 0, j = a.size; i < j; i++) { use(a[i]) }',
      code: 'for (let i = 0, j = a.size; i < j; i++) { use(a[i]) }',
    },
    {
      name: 'allows: for (let i = 0; i < a.size; i++) { use(a[i]) }',
      code: 'for (let i = 0; i < a.size; i++) { use(a[i]) }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i--) { use(a[i]) }',
      code: 'for (let i = 0; i < a.length; i--) { use(a[i]) }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i += 2) { use(a[i]) }',
      code: 'for (let i = 0; i < a.length; i += 2) { use(a[i]) }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i = i + 2) { use(a[i]) }',
      code: 'for (let i = 0; i < a.length; i = i + 2) { use(a[i]) }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; k++) { use(a[i]) }',
      code: 'for (let i = 0; i < a.length; k++) { use(a[i]) }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i++, k++) { use(a[i]) }',
      code: 'for (let i = 0; i < a.length; i++, k++) { use(a[i]) }',
    },
    {
      name: 'allows: const a = 1; for (let i = 0; i < a.length; i++) { use(a[i]) }',
      code: 'const a = 1; for (let i = 0; i < a.length; i++) { use(a[i]) }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i++) { i++; use(a[i]) }',
      code: 'for (let i = 0; i < a.length; i++) { i++; use(a[i]) }',
    },
    {
      name: 'allows: for (let i = 0, j = a.length; i < j; i++) { j--; use(a[i]) }',
      code: 'for (let i = 0, j = a.length; i < j; i++) { j--; use(a[i]) }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i++) { }',
      code: 'for (let i = 0; i < a.length; i++) {  }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i++) { use(i) }',
      code: 'for (let i = 0; i < a.length; i++) { use(i) }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i++) { use(a[i]); a.reverse() }',
      code: 'for (let i = 0; i < a.length; i++) { use(a[i]); a.reverse() }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i++) { a[i] = 0 }',
      code: 'for (let i = 0; i < a.length; i++) { a[i] = 0 }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i++) { a[i]++ }',
      code: 'for (let i = 0; i < a.length; i++) { a[i]++ }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i++) { delete a[i] }',
      code: 'for (let i = 0; i < a.length; i++) { delete a[i] }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i++) { [a[i]] = x }',
      code: 'for (let i = 0; i < a.length; i++) { [a[i]] = x }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i++) { [...a[i]] = x }',
      code: 'for (let i = 0; i < a.length; i++) { [...a[i]] = x }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i++) { ({ k: a[i] } = x) }',
      code: 'for (let i = 0; i < a.length; i++) { ({ k: a[i] } = x) }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i++) { [a[i] = 1] = x }',
      code: 'for (let i = 0; i < a.length; i++) { [a[i] = 1] = x }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i++) { for (a[i] of x) {} }',
      code: 'for (let i = 0; i < a.length; i++) { for (a[i] of x) {} }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i++) { a[i]() }',
      code: 'for (let i = 0; i < a.length; i++) { a[i]() }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i++) { use(a[i + 1]) }',
      code: 'for (let i = 0; i < a.length; i++) { use(a[i + 1]) }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i++) { use(a.i) }',
      code: 'for (let i = 0; i < a.length; i++) { use(a.i) }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i++) { use(a[k]) }',
      code: 'for (let i = 0; i < a.length; i++) { use(a[k]) }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i++) { use(a?.[i]) }',
      code: 'for (let i = 0; i < a.length; i++) { use(a?.[i]) }',
    },
    {
      name: 'allows: for (let i = 0; i < a.length; i++) { function get(i) { return a[i]; } }',
      code: 'for (let i = 0; i < a.length; i++) { function get(i) { return a[i]; } }',
    },
  ],
  invalid: [
    {
      name: 'an array declared after the loop is not followed to its value',
      code: 'function f() { for (let i = 0; i < a.length; i++) { use(a[i]) } } const a = make();',
      errors: [{ messageId: 'forLoop' }],
    },
    {
      name: 'a value from calling a call result may be an array',
      code: 'const a = make()(); for (let i = 0; i < a.length; i++) { use(a[i]) }',
      errors: [{ messageId: 'forLoop' }],
    },
    {
      name: 'reports: for (const i = 0; i < a.length; i++) { use(a[i]) }',
      code: 'for (const i = 0; i < a.length; i++) { use(a[i]) }',
      errors: [{ messageId: 'forLoop' }],
    },
    {
      name: 'reports: let a = [1, 2]; for (let i = 0; i < a.length; i++) { use(a[i]) }',
      code: 'let a = [1, 2]; for (let i = 0; i < a.length; i++) { use(a[i]) }',
      errors: [{ messageId: 'forLoop' }],
    },
    {
      name: "reports: const a = 'a b'.split(' '); for (let i = 0; i < a.length; i++) { use(a[i]) }",
      code: "const a = 'a b'.split(' '); for (let i = 0; i < a.length; i++) { use(a[i]) }",
      errors: [{ messageId: 'forLoop' }],
    },
    {
      name: "reports: let a = 'abc'; a = list(); for (let i = 0; i < a.length; i++) { use(a[i]) }",
      code: "let a = 'abc'; a = list(); for (let i = 0; i < a.length; i++) { use(a[i]) }",
      errors: [{ messageId: 'forLoop' }],
    },
    {
      name: 'reports: for (let i = 0; i < a.length; i++) { use(a[i]) }',
      code: 'for (let i = 0; i < a.length; i++) { use(a[i]) }',
      errors: [{ messageId: 'forLoop' }],
    },
    {
      name: 'reports: for (var i = 0; a.length > i; ++i) { use(a[i]) }',
      code: 'for (var i = 0; a.length > i; ++i) { use(a[i]) }',
      errors: [{ messageId: 'forLoop' }],
    },
    {
      name: 'reports: for (let i = 0; i < a["length"]; i += 1) { use(a[i]) }',
      code: 'for (let i = 0; i < a["length"]; i += 1) { use(a[i]) }',
      errors: [{ messageId: 'forLoop' }],
    },
    {
      name: 'reports: for (let i = 0; i < a.length; i = i + 1) { use(a[i]) }',
      code: 'for (let i = 0; i < a.length; i = i + 1) { use(a[i]) }',
      errors: [{ messageId: 'forLoop' }],
    },
    {
      name: 'reports: for (let i = 0; i < a.length; i = 1 + i) { use(a[i]) }',
      code: 'for (let i = 0; i < a.length; i = 1 + i) { use(a[i]) }',
      errors: [{ messageId: 'forLoop' }],
    },
    {
      name: 'reports: for (let i = 0, j = a.length; j > i; i++) { use(a[i]) }',
      code: 'for (let i = 0, j = a.length; j > i; i++) { use(a[i]) }',
      errors: [{ messageId: 'forLoop' }],
    },
    {
      name: 'reports: for (let i = 0, j = a.length; i < j; i++, j) { use(a[i]) }',
      code: 'for (let i = 0, j = a.length; i < j; i++, j) { use(a[i]) }',
      errors: [{ messageId: 'forLoop' }],
    },
    {
      name: 'reports: for (let i = 0; i < a.length; i++) { a[i].go(); log(i, a[i]) }',
      code: 'for (let i = 0; i < a.length; i++) { a[i].go(); log(i, a[i]) }',
      errors: [{ messageId: 'forLoop' }],
    },
    {
      name: 'reports: const a = [1]; for (let i = 0; i < a.length; i++) { use(a[i]) }',
      code: 'const a = [1]; for (let i = 0; i < a.length; i++) { use(a[i]) }',
      errors: [{ messageId: 'forLoop' }],
    },
    {
      name: 'reports: for (let i = 0; i < a.length; i++) { use(a[i]) } use(i);',
      code: 'for (let i = 0; i < a.length; i++) { use(a[i]) } use(i);',
      errors: [{ messageId: 'forLoop' }],
    },
  ],
});

const typedRuleTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      projectService: { allowDefaultProject: ['*.ts'] },
      tsconfigRootDir: import.meta.dirname,
    },
  },
});

const walk = (declaration: string) =>
  `${declaration} for (let i = 0; i < a.length; i++) { use(a[i]) }`;
const inGeneric = (bound: string) =>
  `function f<T${bound}>(a: T) { for (let i = 0; i < a.length; i++) { use(a[i]) } }`;

typedRuleTester.run('no-for-loop (typed)', noForLoop, {
  valid: [
    {
      name: 'an array-like with only a length cannot be walked by for…of',
      code: walk('declare const a: ArrayLike<number>;'),
    },
    {
      name: 'a union with one non-iterable member cannot be walked by for…of',
      code: walk('declare const a: number[] | ArrayLike<number>;'),
    },
    {
      name: 'a type parameter bounded by an array-like cannot be walked',
      code: inGeneric(' extends ArrayLike<number>'),
    },
  ],
  invalid: [
    {
      name: 'a typed array is iterable',
      code: walk('declare const a: number[];'),
      errors: [{ messageId: 'forLoop' }],
    },
    {
      name: 'an any value may be iterable',
      code: walk('declare const a: any;'),
      errors: [{ messageId: 'forLoop' }],
    },
    {
      name: 'a type parameter bounded by an array is iterable',
      code: inGeneric(' extends number[]'),
      errors: [{ messageId: 'forLoop' }],
    },
    {
      name: 'an unbounded type parameter may be iterable',
      code: inGeneric(''),
      errors: [{ messageId: 'forLoop' }],
    },
  ],
});
