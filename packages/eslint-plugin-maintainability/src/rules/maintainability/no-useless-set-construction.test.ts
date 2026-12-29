/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUselessSetConstruction } from './no-useless-set-construction';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const useless = (method: string) => ({
  messageId: 'uselessSet' as const,
  data: { method },
});
const sets = 'const a = new Set(), b = new Set(), m = new Map(); ';

ruleTester.run('no-useless-set-construction', noUselessSetConstruction, {
  valid: [
    {
      name: 'silent: a union of two kinds',
      code: 'function f(s: Set<number> | number[]) { new Set(s.union(s)); }',
    },
    {
      name: 'silent: a qualified type name',
      code: 'function f(s: Foo.Set) { new Set(s.union(s)); }',
    },
    {
      name: 'silent: a type that is no collection',
      code: 'function f(s: Array<number>) { new Set(s.union(s)); }',
    },
    {
      name: 'silent: no annotation',
      code: 'function f(s) { new Set(s.union(s)); }',
    },
    {
      name: 'silent: a redeclared `Set` type',
      code: 'type Set<T> = T; function f(s: Set<number>) { new Set(s.union(s)); }',
    },
    {
      name: 'silent: a property of a call result',
      code: 'const a = new Set(), b = new Set(), m = new Map(); a.union(new Set(f().x));',
    },
    {
      name: 'silent: an annotation that is no literal',
      code: 'function f(o: Foo) { new Set(o.s.union(o.s)); }',
    },
    {
      name: 'silent: a literal type without the member',
      code: 'function f(o: { t: Set<number> }) { new Set(o.s.union(o.s)); }',
    },
    {
      name: 'silent: a method member',
      code: 'function f(o: { s(): void }) { new Set(o.s.union(o.s)); }',
    },
    {
      name: 'silent: an element of s: Foo<Set<number>>',
      code: 'function f(s: Foo<Set<number>>) { const [x] = s; new Set(x.union(x)); }',
    },
    {
      name: 'silent: an element of s: Array',
      code: 'function f(s: Array) { const [x] = s; new Set(x.union(x)); }',
    },
    {
      name: 'silent: an element of s: number',
      code: 'function f(s: number) { const [x] = s; new Set(x.union(x)); }',
    },
    {
      name: 'silent: an element of s',
      code: 'function f(s) { const [x] = s; new Set(x.union(x)); }',
    },
    {
      name: 'silent: an object destructure',
      code: 'function f(s: Set<number>[]) { const { x } = s; new Set(x.union(x)); }',
    },
    {
      name: 'silent: a ternary of two kinds',
      code: 'const a = new Set(), b = new Set(), m = new Map(); new Set((x ? a : m).union(a));',
    },
    {
      name: 'silent: a property the object literal lacks',
      code: 'const a = new Set(), b = new Set(), m = new Map(); new Set(({ ...x, t: a }).s.union(a));',
    },
    {
      name: 'silent: an array literal is not a set',
      code: 'new Set([].union(x));',
    },
    { name: 'allows constructing a set from a variable', code: 'new Set(x);' },
    { name: 'allows constructing an empty set', code: 'new Set();' },
    {
      name: 'allows copying the result of a method on an unknown receiver',
      code: 'new Set(x.union(y));',
    },
    {
      name: 'allows a set constructor with a second argument',
      code: `${sets}new Set(a.union(b), 1);`,
    },
    {
      name: 'allows a set constructor with an explicit type argument',
      code: `${sets}new Set<number>(a.union(b));`,
    },
    {
      name: 'allows an optional call that may produce undefined',
      code: `${sets}new Set(a?.union(b));`,
    },
    {
      name: 'allows copying the result of a non-set method',
      code: `${sets}new Set(a.concat(b));`,
    },
    { name: 'allows copying an existing set', code: `${sets}new Set(a);` },
    {
      name: 'allows converting an unknown value before passing it to union',
      code: `${sets}a.union(new Set(list));`,
    },
    {
      name: 'allows converting a map before passing it to union',
      code: `${sets}a.union(new Set(m));`,
    },
    {
      name: 'allows converting a map values iterator before passing it to union',
      code: `${sets}a.union(new Set(m.values()));`,
    },
    {
      name: 'allows a union called on a value not known to be a set',
      code: `${sets}list.union(new Set(a));`,
    },
    {
      name: 'allows a new set passed as the second argument',
      code: `${sets}a.union(x, new Set(b));`,
    },
    {
      name: 'allows a copy before a method given an unknown call result',
      code: `${sets}new Set(a).union(f());`,
    },
    {
      name: 'allows a copy before a method given an unknown value',
      code: `${sets}new Set(a).union(other);`,
    },
    {
      name: 'allows converting an unknown value before calling union on it',
      code: `${sets}new Set(list).union(b);`,
    },
    {
      name: 'allows a copy before has because no set method follows',
      code: `${sets}new Set(a).has(b);`,
    },
    {
      name: 'allows a copy before reading size',
      code: `${sets}new Set(a).size;`,
    },
    {
      name: 'allows copying when Set is shadowed',
      code: 'const Set = Foo; const a = new Set(); new Set(a.union(a));',
    },
    {
      name: 'allows a self-referencing constant of unknown kind',
      code: 'const a = a; new Set(a.union(a));',
    },
    {
      name: 'allows a reassignable let binding of unknown kind',
      code: 'let a = new Set(); new Set(a.union(a));',
    },
    {
      name: 'silent: selected["union"](new Set(other));',
      code: 'selected["union"](new Set(other));',
    },
  ],
  invalid: [
    {
      name: 'reports a set method spelled as a string subscript',
      code: sets + "new Set(a['union'](b));",
      errors: [useless('union')],
    },
    {
      name: 'reports: a union of one kind',
      code: 'function f(s: Set<number> | ReadonlySet<string>) { new Set(s.union(s)); }',
      errors: [useless('union')],
    },
    {
      name: 'reports: a readonly set',
      code: 'function f(s: ReadonlySet<number>) { new Set(s.union(s)); }',
      errors: [useless('union')],
    },
    {
      name: 'reports: keys of a readonly map',
      code: 'function f(s: Set<number>, m: ReadonlyMap<string, number>) { s.union(new Set(m.keys())); }',
      errors: [useless('union')],
    },
    {
      name: 'reports: a member of a literal type',
      code: 'function f(o: { t(): void; s: Set<number> }) { new Set(o.s.union(o.s)); }',
      errors: [useless('union')],
    },
    {
      name: 'reports: an element of s: Set<number>[]',
      code: 'function f(s: Set<number>[]) { const [x] = s; new Set(x.union(x)); }',
      errors: [useless('union')],
    },
    {
      name: 'reports: an element of s: Array<Set<number>>',
      code: 'function f(s: Array<Set<number>>) { const [x] = s; new Set(x.union(x)); }',
      errors: [useless('union')],
    },
    {
      name: 'reports: an element of s: ReadonlyArray<Set<number>>',
      code: 'function f(s: ReadonlyArray<Set<number>>) { const [x] = s; new Set(x.union(x)); }',
      errors: [useless('union')],
    },
    {
      name: 'reports: an element of s: Set<Set<number>>',
      code: 'function f(s: Set<Set<number>>) { const [x] = s; new Set(x.union(x)); }',
      errors: [useless('union')],
    },
    {
      name: 'reports: an `as` assertion',
      code: 'const a = new Set(), b = new Set(), m = new Map(); new Set((x as Set<number>).union(a));',
      errors: [useless('union')],
    },
    {
      name: 'reports: `satisfies`',
      code: 'const a = new Set(), b = new Set(), m = new Map(); new Set((x satisfies Set<number>).union(a));',
      errors: [useless('union')],
    },
    {
      name: 'reports: `as` over a set',
      code: 'const a = new Set(), b = new Set(), m = new Map(); new Set((a as unknown).union(a));',
      errors: [useless('union')],
    },
    {
      name: 'reports: a non-null assertion',
      code: 'const a = new Set(), b = new Set(), m = new Map(); new Set(a!.union(a));',
      errors: [useless('union')],
    },
    {
      name: 'reports: two sets in a ternary',
      code: 'const a = new Set(), b = new Set(), m = new Map(); new Set((x ? a : b).union(a));',
      errors: [useless('union')],
    },
    {
      name: 'reports: an angle-bracket assertion',
      code: 'const a = new Set(), b = new Set(), m = new Map(); new Set((<Set<number>>x).union(a));',
      errors: [useless('union')],
    },
    {
      name: 'reports: a set in an object literal',
      code: 'const o = { ...x, t: 1, s: new Set() }; new Set(({ ...x, t: 1, s: new Set() }).s.union(({ ...x, t: 1, s: new Set() }).s));',
      errors: [useless('union')],
    },
    {
      name: 'reports copying the set returned by union',
      code: `${sets}new Set(a.union(b));`,
      errors: [useless('union')],
    },
    {
      name: 'reports copying the set returned by a chain of set methods',
      code: `${sets}new Set(a.union(b).difference(a));`,
      errors: [useless('difference')],
    },
    {
      name: 'reports copying a set before passing it to union',
      code: `${sets}a.union(new Set(b));`,
      errors: [useless('union')],
    },
    {
      name: 'reports copying set values before passing them to isSubsetOf',
      code: `${sets}a.isSubsetOf(new Set(b.values()));`,
      errors: [useless('isSubsetOf')],
    },
    {
      name: 'reports converting map keys before passing them to union',
      code: `${sets}a.union(new Set(m.keys()));`,
      errors: [useless('union')],
    },
    {
      name: 'reports copying a set before calling union on it',
      code: `${sets}new Set(a).union(b);`,
      errors: [useless('union')],
    },
    {
      name: 'reports copying a set before isDisjointFrom with a map argument',
      code: `${sets}new Set(a).isDisjointFrom(m);`,
      errors: [useless('isDisjointFrom')],
    },
    {
      name: 'reports a set known from its annotation',
      code: 'function f(a: Set<number>) { a.union(new Set(a.values())); }',
      errors: [useless('union')],
    },
  ],
});
