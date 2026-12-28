/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * The array-method rules under a real TypeScript program.
 *
 * With types, "is this an array" is the checker's answer, not the file's
 * syntax: an alias `type Nums = number[]` is an array, a hand-written
 * `{ sort(): Bag }` is not. The same program also reads the second parameter of
 * a function declared in another file, which syntax alone cannot see.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import * as path from 'node:path';
import { noSharedArrayMutation } from '../../rules/reliability/no-shared-array-mutation';
import { noIgnoredArrayThisArgument } from '../../rules/reliability/no-ignored-array-this-argument';
import { noArrayCallbackExtraParams } from '../../rules/reliability/no-array-callback-extra-params';

/** Building the program is paid by the first case; give it the same budget as the other type-aware suites. */
const TYPE_AWARE_CASE_TIMEOUT_MS = 120_000;

RuleTester.afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = (text, callback) =>
  it(text, callback, TYPE_AWARE_CASE_TIMEOUT_MS);

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      tsconfigRootDir: path.resolve(__dirname, '../../../'),
      projectService: {
        allowDefaultProject: ['src/*.ts'],
        defaultProject: 'tsconfig.json',
      },
    },
  },
});

ruleTester.run('no-shared-array-mutation (type-aware)', noSharedArrayMutation, {
  valid: [
    {
      name: 'a hand-written type with a sort method is not an array',
      code: `type Bag = { sort(): Bag };
export function f(b: Bag) { return b.sort(); }`,
      filename: 'src/array-case.ts',
    },
    {
      name: 'a union with a non-array member is not proven',
      code: `export function f(b: number[] | { sort(): number }) { return b.sort(); }`,
      filename: 'src/array-case.ts',
    },
    {
      name: 'a new instance of an Array subclass is fresh',
      code: `class Foo extends Array<number> {}
export function f() { return new Foo().sort(); }`,
      filename: 'src/array-case.ts',
    },
    {
      name: 'a new Array of the global is fresh',
      code: `export function f() { return new Array<number>(3).sort(); }`,
      filename: 'src/array-case.ts',
    },
    {
      name: 'a statement keeps its in-place intent',
      code: `type Nums = number[];
export function f(n: Nums) { n.sort(); }`,
      filename: 'src/array-case.ts',
    },
  ],
  invalid: [
    {
      name: 'a parameter whose class extends Array is an array',
      code: `class Foo extends Array<number> {}
export function f(x: Foo) { return x.sort(); }`,
      filename: 'src/array-case.ts',
      errors: [{ messageId: 'sharedMutation' }],
    },
    {
      name: 'a parameter whose interface extends Array is an array',
      code: `interface Bag extends Array<number> {}
export function f(x: Bag) { return x.reverse(); }`,
      filename: 'src/array-case.ts',
      errors: [{ messageId: 'sharedMutation' }],
    },
    {
      name: 'an alias of an array type is an array',
      code: `type Nums = number[];
export function f(n: Nums) { return n.sort(); }`,
      filename: 'src/array-case.ts',
      errors: [{ messageId: 'sharedMutation' }],
    },
    {
      name: 'a union of two array types is an array',
      code: `export function f(n: number[] | string[]) { return n.reverse(); }`,
      filename: 'src/array-case.ts',
      errors: [{ messageId: 'sharedMutation' }],
    },
    {
      name: 'a tuple is an array',
      code: `declare const pair: readonly [number, number];
export const r = (pair as [number, number]).reverse();`,
      filename: 'src/array-case.ts',
      errors: [{ messageId: 'sharedMutation' }],
    },
  ],
});

ruleTester.run(
  'no-ignored-array-this-argument (type-aware)',
  noIgnoredArrayThisArgument,
  {
    valid: [
      {
        name: 'a hand-written type with a map method is not an array',
        code: `type Stream = { map(f: (x: number) => number, o: object): Stream };
export function f(s: Stream, o: object) { return s.map((x) => x, o); }`,
        filename: 'src/array-case.ts',
      },
    ],
    invalid: [
      {
        name: 'an alias of an array type is an array',
        code: `type Nums = number[];
export function f(n: Nums, o: object) { return n.map((x) => x, o); }`,
        filename: 'src/array-case.ts',
        errors: [{ messageId: 'ignoredThisArgument' }],
      },
    ],
  },
);

ruleTester.run(
  'no-array-callback-extra-params (type-aware)',
  noArrayCallbackExtraParams,
  {
    valid: [
      {
        name: 'an optional number second parameter is an index on purpose',
        code: `declare function at(x: string, i?: number): string;
export const r = ['a'].map(at);`,
        filename: 'src/array-case.ts',
      },
      {
        name: 'an optional any second parameter says nothing',
        code: `declare function any1(x: string, i?: any): string;
export const r = ['a'].map(any1);`,
        filename: 'src/array-case.ts',
      },
      {
        name: 'an optional unknown second parameter says nothing',
        code: `declare function unk(x: string, i?: unknown): string;
export const r = ['a'].map(unk);`,
        filename: 'src/array-case.ts',
      },
      {
        name: 'a required second parameter is the index',
        code: `declare function req(x: string, s: string): string;
export const r = ['a'].map(req);`,
        filename: 'src/array-case.ts',
      },
      {
        name: 'a one-parameter function',
        code: `declare function one(x: string): string;
export const r = ['a'].map(one);`,
        filename: 'src/array-case.ts',
      },
      {
        name: 'overloads are not guessed',
        code: `declare function over(x: string): string;
declare function over(x: string, s?: string): string;
export const r = ['a'].map(over);`,
        filename: 'src/array-case.ts',
      },
      {
        name: 'a union of callbacks has no single declaration',
        code: `declare const cb: ((x: string, s?: string) => void) | ((x: string, s?: number) => void);
export const r = ['a'].map(cb);`,
        filename: 'src/array-case.ts',
      },
      {
        name: 'a wrapper arrow',
        code: `declare function lbl(x: string, s?: string): string;
export const r = ['a'].map((x) => lbl(x));`,
        filename: 'src/array-case.ts',
      },
    ],
    invalid: [
      {
        name: 'a function declared elsewhere with an optional string parameter',
        code: `declare function label(x: string, prefix?: string): string;
export const r = ['a'].map(label);`,
        filename: 'src/array-case.ts',
        errors: [{ messageId: 'extraParameter' }],
      },
      {
        name: 'an optional parameter with a nullable object type',
        code: `declare function opts(x: string, o?: { a: number } | null): string;
export const r = ['a'].filter(opts);`,
        filename: 'src/array-case.ts',
        errors: [{ messageId: 'extraParameter' }],
      },
      {
        name: 'parseInt keeps its own reason',
        code: `export const r = ['1'].map(parseInt);`,
        filename: 'src/array-case.ts',
        errors: [{ messageId: 'extraParameter' }],
      },
    ],
  },
);
