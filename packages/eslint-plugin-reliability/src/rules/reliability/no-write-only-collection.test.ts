/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import * as espree from 'espree';

import { noWriteOnlyCollection } from './no-write-only-collection';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-write-only-collection', noWriteOnlyCollection, {
  valid: [
    { name: 'never used', code: `function f() { let x = [1, 2]; }` },
    {
      name: 'returned',
      code: `function f() { let x = []; x.push(1); return x; }`,
    },
    {
      name: 'element read',
      code: `function f() { let x = [1]; console.log(x[0]); }`,
    },
    {
      name: 'read into a variable',
      code: `function f() { let x = [1, 2], y; y = x[1]; }`,
    },
    {
      name: 'iterated',
      code: `function f() { let x = [1]; x.forEach(e => e); x.push(2); }`,
    },
    {
      name: 'for-in',
      code: `function f() { let x = [1]; for (const i in x) use(i); x.push(1); }`,
    },
    {
      name: 'reassigned from a call',
      code: `function f() { let x = [1]; x = x.concat(3); }`,
    },
    {
      name: 'non-mutating call as a statement',
      code: `function f() { let x = [1]; x.push(2); x.concat(3); }`,
    },
    {
      name: 'captured by a returning closure',
      code: `function f() { let x = []; x.push(1); function g() { return x; } return g; }`,
    },
    {
      name: 'assigned from elsewhere',
      code: `function f(e) { let x = [1]; x = e; x.push(1); }`,
    },
    {
      name: 'destructured declaration',
      code: `function f(e) { let { x } = e; x.push(1); }`,
    },
    {
      name: 'loop variable',
      code: `function f(a) { for (const b of a) { b.push(1); } }`,
    },
    { name: 'parameter', code: `function f(p) { p.push(1); }` },
    {
      name: 'property of an object',
      code: `function f() { const a = { x: [] }; a.x.push(1); return a; }`,
    },
    { name: 'exported declaration', code: `export const a = []; a.push(1);` },
    { name: 'exported later', code: `const a = []; a.push(1); export { a };` },
    {
      name: 'a typed array is not a tracked collection',
      code: `function f() { const a = new Uint16Array(2); a[1] = 43; }`,
    },
    {
      name: 'a shadowed Array is not the global',
      code: `function f(Array) { const a = new Array(); a.push(1); }`,
    },
    {
      name: 'a push whose result is used',
      code: `function f() { const a = []; const n = a.push(1); use(n); }`,
    },
    {
      name: 'a computed method name',
      code: `function f(m) { const a = []; a[m](1); }`,
    },
    {
      name: 'a call in a conditional',
      code: `function f(c) { const a = []; c && a.push(1); }`,
    },
    {
      name: 'a non-collection initialiser',
      code: `function f() { const a = make(); a.push(1); }`,
    },
    {
      name: 'one write that is not a collection',
      code: `function f() { let a = []; a = foo(); a.push(1); }`,
    },
    {
      name: 'mutator called on a member of it',
      code: `function f() { const a = [[]]; a[0].push(1); }`,
    },
    {
      name: 'element update expression is a read',
      code: `function f() { const a = [0]; a[0]++; use(a[0]); }`,
    },
    {
      name: 'a redeclared var is not tracked',
      code: `function f() { var a = []; a.push(1); var a = []; }`,
    },
    {
      name: 'a compound write is not a collection',
      code: `function f() { let a = []; a += 'x'; a.push(1); }`,
    },
    {
      name: 'a collection created in an argument is used',
      code: `function f(g) { var x; g.push(x = []); x.push(1); }`,
    },
  ],
  invalid: [
    {
      name: 'a quoted method name still mutates',
      code: `function f() { const a = []; a['push'](1); }`,
      errors: [{ messageId: 'writeOnlyCollection' }],
    },
    {
      name: 'reports function f() { let x = [1, 2]; x.push(1); x = []; x[1] = 42; x[2] +...',
      code: `function f() { let x = [1, 2]; x.push(1); x = []; x[1] = 42; x[2] += 42; x.pop(); x.reverse(); }`,
      errors: [{ messageId: 'writeOnlyCollection' }],
    },
    {
      name: 'reports function f() { let a = new Array(); a[1] = 42; }',
      code: `function f() { let a = new Array(); a[1] = 42; }`,
      errors: [{ messageId: 'writeOnlyCollection' }],
    },
    {
      name: 'reports function f() { let a = Array(); a[1] = 42; }',
      code: `function f() { let a = Array(); a[1] = 42; }`,
      errors: [{ messageId: 'writeOnlyCollection' }],
    },
    {
      name: 'reports function f() { let x; x = new Array(); x[1] = 42; }',
      code: `function f() { let x; x = new Array(); x[1] = 42; }`,
      errors: [{ messageId: 'writeOnlyCollection' }],
    },
    {
      name: "reports function f() { let m = new Map(); m.set(1, 'a'); m.clear(); }",
      code: `function f() { let m = new Map(); m.set(1, 'a'); m.clear(); }`,
      errors: [{ messageId: 'writeOnlyCollection' }],
    },
    {
      name: "reports function f() { let s = new Set(); s.add('a'); s.delete('a'); s = ne...",
      code: `function f() { let s = new Set(); s.add('a'); s.delete('a'); s = new Set(); }`,
      errors: [{ messageId: 'writeOnlyCollection' }],
    },
    {
      name: 'reports function f() { let s = new WeakSet(); s.add({}); s.delete({}); }',
      code: `function f() { let s = new WeakSet(); s.add({}); s.delete({}); }`,
      errors: [{ messageId: 'writeOnlyCollection' }],
    },
    {
      name: 'reports function f() { var x = [], g = function () { x = []; }; x.push(); }',
      code: `function f() { var x = [], g = function () { x = []; }; x.push(); }`,
      errors: [{ messageId: 'writeOnlyCollection' }],
    },
    {
      code: `function f() { var a = new Set(); a.add(1); }`,
      errors: [{ messageId: 'writeOnlyCollection' }],
      name: 'with no globals declared, Set is still the built-in',
      languageOptions: { parser: espree, ecmaVersion: 5 as const },
    },
    {
      name: 'reports const log = []; log.push(1);',
      code: `const log = []; log.push(1);`,
      errors: [{ messageId: 'writeOnlyCollection' }],
    },
    {
      name: 'reports function f() { const a = [3, 1]; a.sort(); a.length = 0; }',
      code: `function f() { const a = [3, 1]; a.sort(); a.length = 0; }`,
      errors: [{ messageId: 'writeOnlyCollection' }],
    },
  ],
});
