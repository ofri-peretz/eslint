/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noEmptyCollectionRead } from './no-empty-collection-read';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-empty-collection-read', noEmptyCollectionRead, {
  valid: [
    {
      name: 'an exported collection is filled by other modules',
      code: `export const registry = new Map(); export function find(k) { return registry.get(k); }`,
    },
    {
      name: 'an exported array that is only read here',
      code: `export const items = []; items.forEach(f);`,
    },
    {
      name: 'a collection exported through a specifier',
      code: `const items = []; items.forEach(f); export { items };`,
    },
    {
      name: 'a collection exported as the default',
      code: `const items = []; items.forEach(f); export default items;`,
    },
    {
      name: 'a collection reachable from an exported object',
      code: `const items = []; items.forEach(f); export const api = { items };`,
    },
    {
      name: 'a non-empty literal',
      code: `function f() { const a = [1, 2]; foo(a[2]); a.forEach(i => i); for (const _ of a) use(_); }`,
    },
    {
      name: 'filled later',
      code: `function f() { const a = []; a.push(1); a.forEach(i => i); }`,
    },
    {
      name: 'a constructor with arguments',
      code: `function f() { const a = new Array(1, 2, 3); a.forEach(i => i); }`,
    },
    {
      name: 'a sized array is not empty',
      code: `function f() { const a = new Array(5); a.forEach(i => i); }`,
    },
    {
      name: 'a Set built from an iterable',
      code: `function f(i) { const s = new Set(i); s.has(1); }`,
    },
    { name: 'a parameter', code: `function f(p) { foo(p[1]); }` },
    {
      name: 'passed as an argument',
      code: `function f() { const a = []; foo(a); foo(a[1]); }`,
    },
    { name: 'returned', code: `function f() { const a = []; return a; }` },
    {
      name: 'in an object literal',
      code: `function f() { const a = []; return { a }; }`,
    },
    {
      name: 'aliased then filled',
      code: `function f() { const a = []; const b = a; b.push(1); foo(a[0]); }`,
    },
    {
      name: 'index assignment',
      code: `function f() { const a = []; a[1] = 42; }`,
    },
    {
      name: 'index assignment then read',
      code: `function f() { const a = []; a[1] = 42; foo(a[1]); }`,
    },
    {
      name: 'destructuring-assignment target',
      code: `function f() { const a = []; [, a[1]] = [4, 2]; foo(a[1]); }`,
    },
    {
      name: 'object-destructuring target',
      code: `function f(o) { const a = []; ({ k: a[1] } = o); foo(a[1]); }`,
    },
    {
      name: 'for-of target',
      code: `function f(o) { const a = []; for (a[0] of o); foo(a[0]); }`,
    },
    {
      name: 'default-value target',
      code: `function f(o) { const a = []; [a[0] = 1] = o; foo(a[0]); }`,
    },
    {
      name: 'rest target',
      code: `function f(o) { const a = []; [...a[0]] = o; foo(a[0]); }`,
    },
    {
      name: 'a filling update',
      code: `function f() { const a = []; a[0]++; foo(a[0]); }`,
    },
    {
      name: 'a delete',
      code: `function f() { const a = []; delete a[0]; foo(a[0]); }`,
    },
    {
      name: 'declared without a value',
      code: `function f() { let a; foo(a[0]); }`,
    },
    { name: 'no declaration', code: `foo(imported[1]);` },
    {
      name: 'a call result',
      code: `function f(init) { const a = init(); foo(a[0]); }`,
    },
    {
      name: 'a destructured declaration',
      code: `function f(o) { const { a } = o; foo(a[0]); }`,
    },
    {
      name: 'replaced by another value',
      code: `function f(o) { let a = []; a = o; foo(a[1]); }`,
    },
    {
      name: 'replaced in a closure',
      code: `function f() { let a = []; g(); a.indexOf('x'); function g() { a = make(); } }`,
    },
    {
      name: 'filled in a closure by index',
      code: `function f() { let a = []; g(); a.indexOf('x'); function g() { a[0] = 42; } }`,
    },
    {
      name: 'logical assignment fills',
      code: `function f() { const a = []; a[0] ||= 'x'; if (a[0]) log(a[0]); }`,
    },
    {
      name: 'nullish assignment fills',
      code: `function f() { const a = []; a[0] ??= 'x'; log(a[0]); }`,
    },
    {
      name: 'a mutating method',
      code: `function f() { const a = []; a.reverse(); a.forEach(i => i); }`,
    },
    {
      name: 'a method named like a reader, used as a value',
      code: `function f() { const a = []; const g = a.forEach; g(); }`,
    },
    {
      name: 'a shadowed constructor',
      code: `function f(Map) { const m = new Map(); m.get(1); }`,
    },
    {
      name: 'exported by name',
      code: `const a = []; export { a }; foo(a[0]);`,
    },
    {
      name: 'a property read is not a lookup',
      code: `function f() { const a = []; return a.length; }`,
    },
    {
      name: 'an element written from another element',
      code: `function f() { const a = []; a[0] = a[1]; }`,
    },
    {
      name: 'a redeclared var is not tracked',
      code: `function f() { var a = []; var a = [1]; foo(a[0]); }`,
    },
  ],
  invalid: [
    {
      name: 'reports const array = []; export function f() { console.log(array[2]); }',
      code: `const array = []; export function f() { console.log(array[2]); }`,
      errors: [{ messageId: 'emptyCollectionRead' }],
    },
    {
      name: 'reports function f(o) { const a = []; return a.concat(o); }',
      code: `function f(o) { const a = []; return a.concat(o); }`,
      errors: [{ messageId: 'emptyCollectionRead' }],
    },
    {
      name: 'reports const a = []; function f() { console.log(a[2]); console.log(a[2]); ...',
      code: `const a = []; function f() { console.log(a[2]); console.log(a[2]); console.log(a[2]); console.log(a[2]); }`,
      errors: [
        { messageId: 'emptyCollectionRead' },
        { messageId: 'emptyCollectionRead' },
        { messageId: 'emptyCollectionRead' },
        { messageId: 'emptyCollectionRead' },
      ],
    },
    {
      name: 'reports const a = []; function f() { for (const _ of a) {} for (const _ in ...',
      code: `const a = []; function f() { for (const _ of a) {} for (const _ in a) {} a.forEach(i => i); a[Symbol.iterator](); }`,
      errors: [
        { messageId: 'emptyCollectionRead' },
        { messageId: 'emptyCollectionRead' },
        { messageId: 'emptyCollectionRead' },
        { messageId: 'emptyCollectionRead' },
      ],
    },
    {
      name: 'reports function f() { const a = new Array(); a.forEach(i => i); const b = ...',
      code: `function f() { const a = new Array(); a.forEach(i => i); const b = Array(); b.map(i => i); const m = new Map(); m.get(1); const s = new Set(); s.has(1); }`,
      errors: [
        { messageId: 'emptyCollectionRead' },
        { messageId: 'emptyCollectionRead' },
        { messageId: 'emptyCollectionRead' },
        { messageId: 'emptyCollectionRead' },
      ],
    },
    {
      name: 'reports function f() { const a = []; a[1] += 42; }',
      code: `function f() { const a = []; a[1] += 42; }`,
      errors: [{ messageId: 'emptyCollectionRead' }],
    },
    {
      name: 'reports function f() { const a = []; foo(a[1]); }',
      code: `function f() { const a = []; foo(a[1]); }`,
      errors: [{ messageId: 'emptyCollectionRead' }],
    },
    {
      name: 'reports function f() { let a; a = []; a.forEach(i => i); }',
      code: `function f() { let a; a = []; a.forEach(i => i); }`,
      errors: [{ messageId: 'emptyCollectionRead' }],
    },
    {
      name: 'reports export let a = []; foo(a[1]);',
      code: `export let a = []; foo(a[1]);`,
      errors: [{ messageId: 'emptyCollectionRead' }],
    },
    {
      name: 'reports function f() { const a = []; for (const x of a[0]) use(x); }',
      code: `function f() { const a = []; for (const x of a[0]) use(x); }`,
      errors: [{ messageId: 'emptyCollectionRead' }],
    },
    {
      name: 'reports function f() { const a = []; for (const x in a[0]) use(x); }',
      code: `function f() { const a = []; for (const x in a[0]) use(x); }`,
      errors: [{ messageId: 'emptyCollectionRead' }],
    },
    {
      name: 'reports function f() { const a = []; const o = { k: a[0] }; use(o); }',
      code: `function f() { const a = []; const o = { k: a[0] }; use(o); }`,
      errors: [{ messageId: 'emptyCollectionRead' }],
    },
    {
      name: 'reports function f() { const a = []; typeof a[0]; }',
      code: `function f() { const a = []; typeof a[0]; }`,
      errors: [{ messageId: 'emptyCollectionRead' }],
    },
    {
      name: 'reports function f() { const a = []; const { x = a[0] } = o; }',
      code: `function f() { const a = []; const { x = a[0] } = o; }`,
      errors: [{ messageId: 'emptyCollectionRead' }],
    },
  ],
});
