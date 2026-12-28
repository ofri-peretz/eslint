/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noAsyncIteratorCallback } from './no-async-iterator-callback';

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

ruleTester.run('no-async-iterator-callback', noAsyncIteratorCallback, {
  valid: [
    {
      name: 'the result of an immediately invoked function expression is not proven an iterator',
      code: '(function () {})().some(async (x) => x);',
    },
    {
      name: 'a computed method call is not proven to return an iterator',
      code: 'foo[bar]().some(async (x) => x);',
    },
    {
      name: 'allows: Iterator.from(v).filter(x => x);',
      code: 'Iterator.from(v).filter(x => x);',
    },
    {
      name: 'allows: arr.filter(async x => x);',
      code: 'arr.filter(async x => x);',
    },
    {
      name: 'allows: [1].forEach(async x => x);',
      code: '[1].forEach(async x => x);',
    },
    {
      name: 'allows: object.values().some(async x => x);',
      code: 'object.values().some(async x => x);',
    },
    {
      name: 'allows: Iterator.from(v).map(async x => x);',
      code: 'Iterator.from(v).map(async x => x);',
    },
    {
      name: 'allows: Iterator.from(v).filter();',
      code: 'Iterator.from(v).filter();',
    },
    {
      name: 'allows: Iterator.from(v).filter(...fs);',
      code: 'Iterator.from(v).filter(...fs);',
    },
    {
      name: 'allows: Iterator.from(v)[m](async x => x);',
      code: 'Iterator.from(v)[m](async x => x);',
    },
    { name: 'allows: f(async x => x);', code: 'f(async x => x);' },
    {
      name: 'allows: Iterator.from(v).filter(async function* () {});',
      code: 'Iterator.from(v).filter(async function* () {});',
    },
    {
      name: 'allows: new Uint8Array().filter(async x => x);',
      code: 'new Uint8Array().filter(async x => x);',
    },
    {
      name: 'allows: async function* g() {} g().filter(async x => x);',
      code: 'async function* g() {} g().filter(async x => x);',
    },
    {
      name: 'allows: function g() {} g().filter(async x => x);',
      code: 'function g() {} g().filter(async x => x);',
    },
    {
      name: 'allows: const g = 1; g().filter(async x => x);',
      code: 'const g = 1; g().filter(async x => x);',
    },
    {
      name: 'allows: h().filter(async x => x);',
      code: 'h().filter(async x => x);',
    },
    {
      name: 'allows: let it = Iterator.from(v); it.filter(async x => x);',
      code: 'let it = Iterator.from(v); it.filter(async x => x);',
    },
    {
      name: 'allows: AsyncIterator.from(v).filter(async x => x);',
      code: 'AsyncIterator.from(v).filter(async x => x);',
    },
    {
      name: 'allows: const Iterator = q; Iterator.from(v).filter(async x => x);',
      code: 'const Iterator = q; Iterator.from(v).filter(async x => x);',
    },
    {
      name: 'allows: let cb = async () => 1; cb = () => 0; Iterator.from(v).filter(cb);',
      code: 'let cb = async () => 1; cb = () => 0; Iterator.from(v).filter(cb);',
    },
    {
      name: 'allows: async function cb() {} cb = other; Iterator.from(v).filter(cb);',
      code: 'async function cb() {} cb = other; Iterator.from(v).filter(cb);',
    },
    {
      name: 'allows: Iterator.from(v).filter(cb);',
      code: 'Iterator.from(v).filter(cb);',
    },
    {
      name: 'allows: a[Symbol.iterator]().filter(async x => x);',
      code: 'a[Symbol.iterator]().filter(async x => x);',
    },
    {
      name: 'allows: function f(it: AsyncIterator<number>) { it.filter(async x => x); }',
      code: 'function f(it: AsyncIterator<number>) { it.filter(async x => x); }',
    },
    {
      name: 'allows: type Iterator<T> = T[]; function f(it: Iterator<number>) { it.filter(async x => x); }',
      code: 'type Iterator<T> = T[]; function f(it: Iterator<number>) { it.filter(async x => x); }',
    },
    {
      name: 'allows: (it as AsyncIterator<number>).filter(async x => x);',
      code: '(it as AsyncIterator<number>).filter(async x => x);',
    },
    {
      name: 'allows: const {cb} = async () => 1; Iterator.from(v).filter(cb);',
      code: 'const {cb} = async () => 1; Iterator.from(v).filter(cb);',
    },
    {
      name: 'allows: async function cb() {} function cb() {} Iterator.from(v).filter(cb);',
      code: 'async function cb() {} function cb() {} Iterator.from(v).filter(cb);',
    },
    {
      name: 'allows: new Foo().values().filter(async x => x);',
      code: 'new Foo().values().filter(async x => x);',
    },
  ],
  invalid: [
    {
      name: 'an iterator obtained through optional chaining is still an iterator',
      code: 'const s = new Set(); const it = s?.values(); it.some(async (x) => x);',
      errors: [{ messageId: 'asyncCallback' }],
    },
    ...[
      'function f(it: IteratorObject<number> | undefined) { it?.filter(async x => x); }',
      'function f(it: Generator<number>) { it!.map(g).some(async x => x); }',
      '(it as IteratorObject<number>).filter(async x => x);',
      'const m = "filter"; Iterator.from(v)[m](async x => x);',
      'let cb = async x => x; Iterator.from(v).filter(cb);',
      'var cb = async x => x; Iterator.from(v).some(cb);',
      'function cb(x: number): Promise<boolean>; async function cb(x: number) { return true; } Iterator.from(v).filter(cb);',
    ].map((code) => ({
      code,
      errors: [{ messageId: 'asyncCallback' as const }],
    })),
    {
      name: 'reports: (<IteratorObject<number>>it).filter(async x => x);',
      code: '(<IteratorObject<number>>it).filter(async x => x);',
      filename: 'file.ts',
      errors: [{ messageId: 'asyncCallback' }],
    },
    {
      name: 'reports: Iterator.from(v).filter(async x => x);',
      code: 'Iterator.from(v).filter(async x => x);',
      errors: [{ messageId: 'asyncCallback' }],
    },
    {
      name: 'reports: Iterator.from(v)["forEach"](async function (x) { await f(x); });',
      code: 'Iterator.from(v)["forEach"](async function (x) { await f(x); });',
      errors: [{ messageId: 'asyncCallback' }],
    },
    {
      name: 'reports: globalThis.Iterator.concat(a, b).some(async x => x);',
      code: 'globalThis.Iterator.concat(a, b).some(async x => x);',
      errors: [{ messageId: 'asyncCallback' }],
    },
    {
      name: 'reports: [1].values().every(async x => x);',
      code: '[1].values().every(async x => x);',
      errors: [{ messageId: 'asyncCallback' }],
    },
    {
      name: 'reports: new Set().values().find(async x => x);',
      code: 'new Set().values().find(async x => x);',
      errors: [{ messageId: 'asyncCallback' }],
    },
    {
      name: 'reports: new Map().entries().flatMap(async x => x);',
      code: 'new Map().entries().flatMap(async x => x);',
      errors: [{ messageId: 'asyncCallback' }],
    },
    {
      name: 'reports: [1][Symbol.iterator]().forEach(async x => x);',
      code: '[1][Symbol.iterator]().forEach(async x => x);',
      errors: [{ messageId: 'asyncCallback' }],
    },
    {
      name: 'reports: new Set()[Symbol.iterator]().filter(async x => x);',
      code: 'new Set()[Symbol.iterator]().filter(async x => x);',
      errors: [{ messageId: 'asyncCallback' }],
    },
    {
      name: 'reports: function* g() {} g().filter(async x => x);',
      code: 'function* g() {} g().filter(async x => x);',
      errors: [{ messageId: 'asyncCallback' }],
    },
    {
      name: 'reports: Iterator.from(v).map(f).take(2).drop(1).filter(async x => x);',
      code: 'Iterator.from(v).map(f).take(2).drop(1).filter(async x => x);',
      errors: [{ messageId: 'asyncCallback' }],
    },
    {
      name: 'reports: const it = Iterator.from(v); it?.filter(async x => x);',
      code: 'const it = Iterator.from(v); it?.filter(async x => x);',
      errors: [{ messageId: 'asyncCallback' }],
    },
    {
      name: 'reports: const cb = async () => 1; Iterator.from(v).filter(cb);',
      code: 'const cb = async () => 1; Iterator.from(v).filter(cb);',
      errors: [{ messageId: 'asyncCallback' }],
    },
    {
      name: 'reports: async function cb() {} Iterator.from(v).filter(cb);',
      code: 'async function cb() {} Iterator.from(v).filter(cb);',
      errors: [{ messageId: 'asyncCallback' }],
    },
    {
      name: 'reports: Iterator.from(v)?.map(f).filter(async x => x);',
      code: 'Iterator.from(v)?.map(f).filter(async x => x);',
      errors: [{ messageId: 'asyncCallback' }],
    },
  ],
});

typed.run('no-async-iterator-callback (typed)', noAsyncIteratorCallback, {
  valid: [
    {
      name: 'allows: declare const a: number[]; a.filter(async x => x);',
      code: 'declare const a: number[]; a.filter(async x => x);',
      filename: 'file.ts',
    },
    {
      name: 'allows: declare const it: any; it.filter(async (x: number) => x);',
      code: 'declare const it: any; it.filter(async (x: number) => x);',
      filename: 'file.ts',
    },
    {
      name: 'allows: declare const it: SetIterator<number>; declare const cb: (x: number) => boolean; it.filter(cb);',
      code: 'declare const it: SetIterator<number>; declare const cb: (x: number) => boolean; it.filter(cb);',
      filename: 'file.ts',
    },
  ],
  invalid: [
    ...[
      'declare const cb: () => PromiseLike<boolean>; Iterator.from([1]).filter(cb);',
      'declare const cb: () => boolean | Promise<boolean>; Iterator.from([1]).filter(cb);',
      'declare const cb: (() => Promise<boolean>) | undefined; Iterator.from([1]).filter(cb!);',
      'function f<T extends boolean | PromiseLike<boolean>>(cb: () => T) { Iterator.from([1]).filter(cb); }',
    ].map((code) => ({
      code,
      filename: 'file.ts',
      errors: [{ messageId: 'asyncCallback' as const }],
    })),
    {
      name: 'reports: declare const it: SetIterator<number>; it.forEach(async x => x);',
      code: 'declare const it: SetIterator<number>; it.forEach(async x => x);',
      filename: 'file.ts',
      errors: [{ messageId: 'asyncCallback' }],
    },
    {
      name: 'reports: declare const it: SetIterator<number>; declare const cb: (x: number) => Promise<boolean>; it.filter(cb);',
      code: 'declare const it: SetIterator<number>; declare const cb: (x: number) => Promise<boolean>; it.filter(cb);',
      filename: 'file.ts',
      errors: [{ messageId: 'asyncCallback' }],
    },
  ],
});
