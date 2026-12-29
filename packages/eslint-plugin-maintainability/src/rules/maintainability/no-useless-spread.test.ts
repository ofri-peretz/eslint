/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUselessSpread } from './no-useless-spread';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const literal = { messageId: 'spreadLiteral' as const };
const iterable = { messageId: 'spreadIterable' as const };
const clone = { messageId: 'cloneArray' as const };

ruleTester.run('no-useless-spread', noUselessSpread, {
  valid: [
    {
      name: 'silent: a computed Promise method takes the array',
      code: 'Promise[m]([...b]);',
    },
    {
      name: 'silent: a loop binding has no initialiser',
      code: 'for (const x of y) g([...x.map(f)]);',
    },
    {
      name: 'silent: a map over a Set',
      code: 'function f(s: Set<number>) { return [...s.map(g)]; }',
    },
    { name: 'silent: a string slice', code: "const a = [...'abc'.slice(1)];" },
    {
      name: 'silent: a slice of an instance',
      code: 'const a = [...new Foo().slice()];',
    },
    {
      name: 'silent: a typed array',
      code: 'const a = [...Int8Array.from(x).slice()];',
    },
    {
      name: 'silent: Uint8Array',
      code: 'const a = [...Uint8Array.from(x).slice()];',
    },
    {
      name: 'silent: Uint8ClampedArray',
      code: 'const a = [...Uint8ClampedArray.from(x).slice()];',
    },
    {
      name: 'silent: Int16Array',
      code: 'const a = [...Int16Array.from(x).slice()];',
    },
    {
      name: 'silent: Uint16Array',
      code: 'const a = [...Uint16Array.from(x).slice()];',
    },
    {
      name: 'silent: Int32Array',
      code: 'const a = [...Int32Array.from(x).slice()];',
    },
    {
      name: 'silent: Uint32Array',
      code: 'const a = [...Uint32Array.from(x).slice()];',
    },
    {
      name: 'silent: Float16Array',
      code: 'const a = [...Float16Array.from(x).slice()];',
    },
    {
      name: 'silent: Float32Array',
      code: 'const a = [...Float32Array.from(x).slice()];',
    },
    {
      name: 'silent: Float64Array',
      code: 'const a = [...Float64Array.from(x).slice()];',
    },
    {
      name: 'silent: BigInt64Array',
      code: 'const a = [...BigInt64Array.from(x).slice()];',
    },
    {
      name: 'silent: BigUint64Array',
      code: 'const a = [...BigUint64Array.from(x).slice()];',
    },
    {
      name: 'silent: a call on an instance',
      code: 'const a = [...new Foo().bar().slice()];',
    },
    {
      name: 'silent: a const string',
      code: "const s = 'x'; const a = [...s.slice()];",
    },
    {
      name: 'silent: a computed Promise method',
      code: 'const a = [...await Promise[m](b)];',
    },
    { name: 'silent: a plain call', code: 'const a = [...f()];' },
    {
      name: 'silent: splitting a custom receiver',
      code: "function f(s: Splitter) { return [...s.split('')]; }",
    },
    {
      name: 'silent: a computed Object method',
      code: 'Object[x](a, { ...b });',
    },
    { name: 'silent: only spread arguments', code: 'Object.assign(...a);' },
    { name: 'allows copying an array with spread', code: 'const a = [...b];' },
    { name: 'allows appending to a spread copy', code: 'const a = [...b, 1];' },
    {
      name: 'allows spreading a map over an unknown receiver',
      code: 'const a = [...s.map(f)];',
    },
    {
      name: 'allows spreading the keys iterator of a sparse array literal',
      code: 'const a = [...[1, , 3].keys()];',
    },
    {
      name: 'allows spreading an object literal that sets the prototype',
      code: 'const a = { ...{ __proto__: p } };',
    },
    {
      name: 'allows spreading an array literal into an object',
      code: 'const a = { ...[1] };',
    },
    { name: 'allows spreading a variable into a call', code: 'f(...b);' },
    {
      name: 'allows a copy passed to an unknown constructor',
      code: 'new Foo([...b]);',
    },
    {
      name: 'allows a copy passed as the second argument of Set',
      code: 'new Set(a, [...b]);',
    },
    {
      name: 'allows a copy passed to all on a non-Promise object',
      code: 'foo.all([...b]);',
    },
    {
      name: 'allows a copy passed to Promise.resolve',
      code: 'Promise.resolve([...b]);',
    },
    {
      name: 'allows a copy passed to an ordinary function',
      code: 'f([...b]);',
    },
    {
      name: 'allows yielding a copy as a single value',
      code: 'function* g() { yield [...b]; }',
    },
    {
      name: 'allows iterating a copy while deleting from the original set',
      code: 'for (const x of [...set]) { set.delete(x); }',
    },
    {
      name: 'allows iterating a copy while popping from the original array',
      code: 'for (const x of [...this.items]) { this.items.pop(); }',
    },
    {
      name: 'allows Object.assign with a spread source that adds a property',
      code: 'Object.assign(a, { ...b, c });',
    },
    {
      name: 'allows a spread copy as the Object.assign target',
      code: 'Object.assign({ ...b }, c);',
    },
    {
      name: 'allows an empty object source in Object.assign',
      code: 'Object.assign(a, {});',
    },
    {
      name: 'allows a spread passed to assign on a shadowing object',
      code: 'const Object2 = {}; Object2.assign(a, { ...b });',
    },
    {
      name: 'allows a copy passed to a shadowed Set',
      code: 'const Set = Foo; new Set([...b]);',
    },
    {
      name: 'allows spreading an awaited call of unknown result',
      code: 'const a = [...await foo()];',
    },
    {
      name: 'allows spreading an optional map call',
      code: 'const a = [...o?.map(f)];',
    },
    {
      name: 'allows spreading a computed method call',
      code: 'const a = [...x[method]()];',
    },
    {
      name: 'silent: const o = { ...{ read() { return super.value; } } };',
      code: 'const o = { ...{ read() { return super.value; } } };',
    },
    {
      name: 'silent: Object.assign(...args, { ...source });',
      code: 'Object.assign(...args, { ...source });',
    },
    {
      name: 'silent: const t: string = "x"; const a = [...t.slice(1)];',
      code: 'const t: string = "x"; const a = [...t.slice(1)];',
    },
  ],
  invalid: [
    {
      name: 'reports: a rest parameter typed as an array',
      code: 'function f(...parts: string[]) { return [...parts.map(g)]; }',
      errors: [clone],
    },
    {
      name: 'reports: a ReadonlyArray',
      code: 'function f(s: ReadonlyArray<number>) { return [...s.map(g)]; }',
      errors: [clone],
    },
    {
      name: 'reports: a mapped array literal',
      code: 'const a = [...[1].map(f)];',
      errors: [clone],
    },
    {
      name: 'reports: a `new Array` clone',
      code: 'const a = [...new Array(2).slice()];',
      errors: [clone],
    },
    {
      name: 'reports: a slice of an unknown call',
      code: 'const a = [...foo.bar().slice()];',
      errors: [clone],
    },
    {
      name: 'reports: a slice of a bare call result',
      code: 'const a = [...f().slice()];',
      errors: [clone],
    },
    {
      name: 'reports: a slice of a const array',
      code: 'const s = [1]; const a = [...s.slice()];',
      errors: [clone],
    },
    {
      name: 'reports: Array.of',
      code: 'const a = [...Array.of(1)];',
      errors: [clone],
    },
    {
      name: 'reports: splitting a string parameter',
      code: "function f(s: string) { return [...s.split('')]; }",
      errors: [clone],
    },
    {
      name: 'reports: const a = [1, ...[, 2]];',
      code: 'const a = [1, ...[, 2]];',
      errors: [{ messageId: 'spreadLiteral' }],
    },
    {
      name: 'reports: const a = [...b.slice()];',
      code: 'const a = [...b.slice()];',
      errors: [{ messageId: 'cloneArray' }],
    },
    {
      name: 'reports: const a = [...x.split(sep)];',
      code: 'const a = [...x.split(sep)];',
      errors: [{ messageId: 'cloneArray' }],
    },
    {
      name: 'reports: new Set(...iterable);',
      code: 'new Set(...iterable);',
      errors: [{ messageId: 'spreadArguments' }],
    },
    {
      name: 'reports: const a = [...list.toSorted()];',
      code: 'const a = [...list.toSorted()];',
      errors: [{ messageId: 'cloneArray' }],
    },
    {
      name: 'reports spreading an array literal into an array literal',
      code: 'const a = [...[1, 2], 3];',
      errors: [literal],
    },
    {
      name: 'reports spreading an object literal into an object literal',
      code: 'const a = { ...{ b, c } };',
      errors: [literal],
    },
    {
      name: 'reports spreading an array literal into call arguments',
      code: 'f(...[1, 2]);',
      errors: [literal],
    },
    {
      name: 'reports spreading an array literal into constructor arguments',
      code: 'new F(...[1]);',
      errors: [literal],
    },
    {
      name: 'reports spreading a spread copy inside another array',
      code: 'const a = [...[...b]];',
      errors: [literal],
    },
    {
      name: 'reports spreading an object literal into Object.assign',
      code: 'Object.assign(a, { ...b, ...c });',
      errors: [literal],
    },
    {
      name: 'reports copying an iterable before passing it to Set',
      code: 'new Set([...b]);',
      errors: [iterable],
    },
    {
      name: 'reports copying an iterable before passing it to WeakMap',
      code: 'new WeakMap([...b]);',
      errors: [iterable],
    },
    {
      name: 'reports copying an iterable before passing it to Promise.all',
      code: 'Promise.all([...b]);',
      errors: [iterable],
    },
    {
      name: 'reports copying an iterable before passing it to Array.from',
      code: 'Array.from([...b]);',
      errors: [iterable],
    },
    {
      name: 'reports copying an iterable before passing it to Object.fromEntries',
      code: 'Object.fromEntries([...b]);',
      errors: [iterable],
    },
    {
      name: 'reports copying an iterable before delegating with yield',
      code: 'function* g() { yield* [...b]; }',
      errors: [iterable],
    },
    {
      name: 'reports copying a set only to iterate it',
      code: 'for (const x of [...set]) { f(x); }',
      errors: [iterable],
    },
    {
      name: 'reports copying map keys only to iterate while deleting from the map',
      code: 'for (const x of [...m.keys()]) { m.delete(x); }',
      errors: [iterable],
    },
    {
      name: 'reports cloning the array returned by Object.keys',
      code: 'const a = [...Object.keys(o)];',
      errors: [clone],
    },
    {
      name: 'reports cloning the array returned by Array.from',
      code: 'const a = [...Array.from(b)];',
      errors: [clone],
    },
    {
      name: 'reports cloning a new Array',
      code: 'const a = [...new Array(3)];',
      errors: [clone],
    },
    {
      name: 'reports cloning the array returned by split',
      code: 'const a = [...s.split(",")];',
      errors: [clone],
    },
    {
      name: 'reports cloning the array resolved by Promise.all',
      code: 'const a = [...await Promise.all(b)];',
      errors: [clone],
    },
    {
      name: 'reports cloning the result of map on a const array',
      code: 'const l = [1]; const a = [...l.map(f)];',
      errors: [clone],
    },
    {
      name: 'reports cloning the result of filter on Object.values',
      code: 'const a = [...Object.values(o).filter(f)];',
      errors: [clone],
    },
  ],
});
