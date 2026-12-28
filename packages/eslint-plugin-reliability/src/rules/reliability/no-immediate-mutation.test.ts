/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noImmediateMutation } from './no-immediate-mutation';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-immediate-mutation', noImmediateMutation, {
  valid: [
    {
      name: 'an accessor under an unknown key may be the property being written',
      code: 'const o = { get [foo()]() { return 1; } }; o.a = 1;',
    },
    {
      name: 'allows: const a = { set b(v) {} }; a.b = 2;',
      code: 'const a = { set b(v) {} }; a.b = 2;',
    },
    {
      name: 'allows: const a = { get b() { return 1 } }; a[key] = 2;',
      code: 'const a = { get b() { return 1 } }; a[key] = 2;',
    },
    {
      name: 'allows: const a = { get b() { return 1 } }; Object.assign(a, source);',
      code: 'const a = { get b() { return 1 } }; Object.assign(a, source);',
    },
    {
      name: 'allows: foo = bar = [1]; baz.push(2);',
      code: 'foo = bar = [1]; baz.push(2);',
    },
    {
      name: 'allows: const a = [1]; ; a.push(2);',
      code: 'const a = [1]; ; a.push(2);',
    },
    {
      name: 'allows: const a = [1], b = 1; a.push(2);',
      code: 'const a = [1], b = 1; a.push(2);',
    },
    {
      name: 'allows: const a = [1]; a.push();',
      code: 'const a = [1]; a.push();',
    },
    {
      name: 'allows: const a = [1]; a.push(a[0]);',
      code: 'const a = [1]; a.push(a[0]);',
    },
    {
      name: 'allows: const a = [1]; a.push(a.length);',
      code: 'const a = [1]; a.push(a.length);',
    },
    {
      name: 'allows: const a = [1]; b.push(2);',
      code: 'const a = [1]; b.push(2);',
    },
    {
      name: 'allows: const a = [1]; a?.push(2); const b = []; b.push?.(2);',
      code: 'const a = [1]; a?.push(2); const b = []; b.push?.(2);',
    },
    {
      name: 'allows: const a = [1]; a.pop();',
      code: 'const a = [1]; a.pop();',
    },
    {
      name: 'allows: const [a] = [[]]; a.push(1);',
      code: 'const [a] = [[]]; a.push(1);',
    },
    { name: 'allows: let a; a.push(1);', code: 'let a; a.push(1);' },
    {
      name: 'allows: const a = b; a.push(1);',
      code: 'const a = b; a.push(1);',
    },
    { name: 'allows: a.b = []; a.b.push(1);', code: 'a.b = []; a.b.push(1);' },
    {
      name: 'allows: let a; a ||= []; a.push(1);',
      code: 'let a; a ||= []; a.push(1);',
    },
    {
      name: 'allows: const o = {}; o.a += 1;',
      code: 'const o = {}; o.a += 1;',
    },
    {
      name: 'allows: const o = {}; o.a.b = 1;',
      code: 'const o = {}; o.a.b = 1;',
    },
    {
      name: 'allows: const o = {}; other.a = 1;',
      code: 'const o = {}; other.a = 1;',
    },
    {
      name: 'allows: const o = {}; o.a = o.b;',
      code: 'const o = {}; o.a = o.b;',
    },
    {
      name: 'allows: const o = {}; o[o.k] = 1;',
      code: 'const o = {}; o[o.k] = 1;',
    },
    {
      name: 'allows: const o = { set a(v) {} }; o.a = 1;',
      code: 'const o = { set a(v) {} }; o.a = 1;',
    },
    {
      name: 'allows: class A { #x; m() { const o = {}; o.#x = 1; } }',
      code: 'class A { #x; m() { const o = {}; o.#x = 1; } }',
    },
    {
      name: 'allows: const o = {}; Object.assign(o);',
      code: 'const o = {}; Object.assign(o);',
    },
    {
      name: 'allows: const o = {}; Object.assign(other, x);',
      code: 'const o = {}; Object.assign(other, x);',
    },
    {
      name: 'allows: const o = {}; Object.assign(o, ...x);',
      code: 'const o = {}; Object.assign(o, ...x);',
    },
    {
      name: 'allows: const Object = X; const o = {}; Object.assign(o, x);',
      code: 'const Object = X; const o = {}; Object.assign(o, x);',
    },
    { name: 'allows: const o = {}; o.go();', code: 'const o = {}; o.go();' },
    { name: 'allows: const o = {}; use(o);', code: 'const o = {}; use(o);' },
    {
      name: 'allows: const s = new Set(items); s.add(1);',
      code: 'const s = new Set(items); s.add(1);',
    },
    {
      name: 'allows: const s = new Set(); s.add(...x);',
      code: 'const s = new Set(); s.add(...x);',
    },
    {
      name: 'allows: const s = new Set(); s.add(s.size);',
      code: 'const s = new Set(); s.add(s.size);',
    },
    {
      name: 'allows: const m = new Map(); m.set(...entry, 1);',
      code: 'const m = new Map(); m.set(...entry, 1);',
    },
    {
      name: 'allows: const m = new Map(); m.set(1);',
      code: 'const m = new Map(); m.set(1);',
    },
    {
      name: 'allows: const Set = X; const s = new Set(); s.add(1);',
      code: 'const Set = X; const s = new Set(); s.add(1);',
    },
    {
      name: 'allows: const s = new Foo(); s.add(1); s.set(1, 2);',
      code: 'const s = new Foo(); s.add(1); s.set(1, 2);',
    },
    {
      name: 'allows: const s = new Set(); s.has(1);',
      code: 'const s = new Set(); s.has(1);',
    },
    {
      name: 'allows: const s = new Set(); if (c) s.add(1);',
      code: 'const s = new Set(); if (c) s.add(1);',
    },
    {
      name: 'allows: const x = new Set; x.set(1, 2);',
      code: 'const x = new Set; x.set(1, 2);',
    },
  ],
  invalid: [
    {
      name: 'assigning an undeclared name then pushing is reported',
      code: 'x = []; x.push(1);',
      errors: [{ messageId: 'immediateMutation' }],
    },
    {
      name: 'reports: const a = { b: 1, get c() { return 2 } }; a.b = 2;',
      code: 'const a = { b: 1, get c() { return 2 } }; a.b = 2;',
      errors: [{ messageId: 'immediateMutation' }],
    },
    {
      name: 'reports: let foo, bar; foo = bar = [1]; bar.push(2);',
      code: 'let foo, bar; foo = bar = [1]; bar.push(2);',
      errors: [{ messageId: 'immediateMutation' }],
    },
    {
      name: 'reports: let bar; const foo = bar = new Set(); foo.add(1);',
      code: 'let bar; const foo = bar = new Set(); foo.add(1);',
      errors: [{ messageId: 'immediateMutation' }],
    },
    {
      name: 'reports: const a = [1]; a.push(2);',
      code: 'const a = [1]; a.push(2);',
      errors: [{ messageId: 'immediateMutation' }],
    },
    {
      name: 'reports: const a = []; a["unshift"](...x);',
      code: 'const a = []; a["unshift"](...x);',
      errors: [{ messageId: 'immediateMutation' }],
    },
    {
      name: 'reports: export const a = []; a.push(1);',
      code: 'export const a = []; a.push(1);',
      errors: [{ messageId: 'immediateMutation' }],
    },
    {
      name: 'reports: let a; a = [1]; a.push(2);',
      code: 'let a; a = [1]; a.push(2);',
      errors: [{ messageId: 'immediateMutation' }],
    },
    {
      name: 'reports: const x = 1, a = []; a.push(x);',
      code: 'const x = 1, a = []; a.push(x);',
      errors: [{ messageId: 'immediateMutation' }],
    },
    {
      name: 'reports: const o = {}; o.a = 1;',
      code: 'const o = {}; o.a = 1;',
      errors: [{ messageId: 'immediateMutation' }],
    },
    {
      name: 'reports: const o = {}; o[k] = 1;',
      code: 'const o = {}; o[k] = 1;',
      errors: [{ messageId: 'immediateMutation' }],
    },
    {
      name: 'reports: const o = {}; Object.assign(o, x, y);',
      code: 'const o = {}; Object.assign(o, x, y);',
      errors: [{ messageId: 'immediateMutation' }],
    },
    {
      name: 'reports: const s = new Set(); s.add(1);',
      code: 'const s = new Set(); s.add(1);',
      errors: [{ messageId: 'immediateMutation' }],
    },
    {
      name: 'reports: const s = new WeakSet([a]); s.add(b);',
      code: 'const s = new WeakSet([a]); s.add(b);',
      errors: [{ messageId: 'immediateMutation' }],
    },
    {
      name: 'reports: const m = new Map(); m.set(1, 2);',
      code: 'const m = new Map(); m.set(1, 2);',
      errors: [{ messageId: 'immediateMutation' }],
    },
    {
      name: 'reports: function f() { const m = new WeakMap; m.set(k, v); }',
      code: 'function f() { const m = new WeakMap; m.set(k, v); }',
      errors: [{ messageId: 'immediateMutation' }],
    },
    {
      name: 'reports: class A { static { const a = []; a.push(1); } }',
      code: 'class A { static { const a = []; a.push(1); } }',
      errors: [{ messageId: 'immediateMutation' }],
    },
    {
      name: 'reports: switch (x) { case 1: const a = []; a.push(1); }',
      code: 'switch (x) { case 1: const a = []; a.push(1); }',
      errors: [{ messageId: 'immediateMutation' }],
    },
    {
      name: 'reports: namespace N { const a = []; a.push(1); }',
      code: 'namespace N { const a = []; a.push(1); }',
      errors: [{ messageId: 'immediateMutation' }],
    },
  ],
});
