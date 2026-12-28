/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noComputedPropertyExistenceCheck } from './no-computed-property-existence-check';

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

ruleTester.run(
  'no-computed-property-existence-check',
  noComputedPropertyExistenceCheck,
  {
    valid: [
      {
        name: 'a union of non-plain-object types is not a plain object',
        code: 'function f(m: Map<string, number> | string, k: string) { if (m[k]) {} }',
      },
      {
        name: 'allows: if (Object.hasOwn(object, key) && object[key]) {}',
        code: 'if (Object.hasOwn(object, key) && object[key]) {}',
      },
      {
        name: 'allows: if (Object.hasOwn(object, key)) { if (object[key]) {} }',
        code: 'if (Object.hasOwn(object, key)) { if (object[key]) {} }',
      },
      {
        name: 'allows: for (const key of Object.keys(object)) { if (object[key]) {} }',
        code: 'for (const key of Object.keys(object)) { if (object[key]) {} }',
      },
      { name: 'allows: if (o["a"]) {}', code: 'if (o["a"]) {}' },
      { name: 'allows: if (o[0]) {}', code: 'if (o[0]) {}' },
      { name: 'allows: if (o[-1]) {}', code: 'if (o[-1]) {}' },
      { name: 'allows: if (o[`a`]) {}', code: 'if (o[`a`]) {}' },
      { name: 'allows: if (o[i++]) {}', code: 'if (o[i++]) {}' },
      { name: 'allows: if (o[i - 1]) {}', code: 'if (o[i - 1]) {}' },
      {
        name: 'allows: for (let i = 0; i < n; i++) { if (o[i]) {} }',
        code: 'for (let i = 0; i < n; i++) { if (o[i]) {} }',
      },
      { name: 'allows: const v = o[k];', code: 'const v = o[k];' },
      { name: 'allows: use(o[k]);', code: 'use(o[k]);' },
      { name: 'allows: x = o[k] ?? 1;', code: 'x = o[k] ?? 1;' },
      { name: 'allows: const v = a && o[k];', code: 'const v = a && o[k];' },
      { name: 'allows: if (x === o[k]) {}', code: 'if (x === o[k]) {}' },
      {
        name: 'allows: const a = []; if (a[k]) {}',
        code: 'const a = []; if (a[k]) {}',
      },
      {
        name: 'allows: const s = "ab"; if (s[k]) {}',
        code: 'const s = "ab"; if (s[k]) {}',
      },
      {
        name: 'allows: const s = `a`; if (s[k]) {}',
        code: 'const s = `a`; if (s[k]) {}',
      },
      {
        name: 'allows: const m = new Map(); if (m[k]) {}',
        code: 'const m = new Map(); if (m[k]) {}',
      },
      {
        name: 'allows: const o = Object.create(null); if (o[k]) {}',
        code: 'const o = Object.create(null); if (o[k]) {}',
      },
      {
        name: 'allows: const o = { __proto__: null }; if (o[k]) {}',
        code: 'const o = { __proto__: null }; if (o[k]) {}',
      },
      { name: 'allows: o[k] = !o[k];', code: 'o[k] = !o[k];' },
      {
        name: 'allows: if (k in window) {}',
        code: 'if (k in window) {}',
        languageOptions: { globals: { window: 'readonly' } },
      },
      {
        name: 'allows: if (name in Foo.prototype) {}',
        code: 'if (name in Foo.prototype) {}',
      },
      { name: 'allows: if ("a" in o) {}', code: 'if ("a" in o) {}' },
      {
        name: 'allows: class A { #x; f(o) { return #x in o; } }',
        code: 'class A { #x; f(o) { return #x in o; } }',
      },
      { name: 'allows: for (k in o) {}', code: 'for (k in o) {}' },
      { name: 'allows: x = -o[k];', code: 'x = -o[k];' },
      { name: 'allows: x = f(o[k]);', code: 'x = f(o[k]);' },
      { name: 'allows: x = y ? o[k] : 1;', code: 'x = y ? o[k] : 1;' },
      { name: 'allows: Boolean(x, o[k]);', code: 'Boolean(x, o[k]);' },
      {
        name: 'allows: /** @param {Map<string, number>} c */ function r(c, k) { if (c[k]) {} }',
        code: '/** @param {Map<string, number>} c */ function r(c, k) { if (c[k]) {} }',
      },
      { name: 'allows: kept[i] = !kept[i];', code: 'kept[i] = !kept[i];' },
      { name: 'allows: kept[i] = !!!kept[i];', code: 'kept[i] = !!!kept[i];' },
      {
        name: 'allows: kept[i] = Boolean(!kept[i]);',
        code: 'kept[i] = Boolean(!kept[i]);',
      },
      {
        name: 'allows: this.a[0][i + 1] = !this["a"][0][i + 1];',
        code: 'this.a[0][i + 1] = !this["a"][0][i + 1];',
      },
      {
        name: 'allows: /** @param {string} text */ function r(text, k) { const a = text; if (k in a) {} }',
        code: '/** @param {string} text */ function r(text, k) { const a = text; if (k in a) {} }',
      },
      {
        name: 'allows: /** @returns {Set<string> | ReadonlySet<string>} */ function read() {} if (read()?.[k]) {}',
        code: '/** @returns {Set<string> | ReadonlySet<string>} */ function read() {} if (read()?.[k]) {}',
      },
      {
        name: 'allows: function read(): string[] { return []; } if (read()[k]) {}',
        code: 'function read(): string[] { return []; } if (read()[k]) {}',
        filename: 'file.ts',
      },
      {
        name: 'allows: function r(c: Map<string, number>, k: string) { if (c[k]) {} }',
        code: 'function r(c: Map<string, number>, k: string) { if (c[k]) {} }',
        filename: 'file.ts',
      },
    ],
    invalid: [
      {
        name: 'a union that includes a plain object type is checked',
        code: 'function f(m: Record<string, number> | string, k: string) { if (m[k]) {} }',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'the result of a function held in a variable has no declared type to trust',
        code: 'const make = () => ({}); function f(k) { if (make()[k]) {} }',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'negating a read from a different object is not a toggle',
        code: 'a.o[k] = !o[k];',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'negating a read under a different key property is not a toggle',
        code: 'o[k.a] = !o[k.b];',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'negating a read under a differently computed key is not a toggle',
        code: 'o[i * 2] = !o[i + 2];',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: if (Object.hasOwn(other, key) && object[key]) {}',
        code: 'if (Object.hasOwn(other, key) && object[key]) {}',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: if (Object.hasOwn(object, key) || object[key]) {}',
        code: 'if (Object.hasOwn(object, key) || object[key]) {}',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: for (const key of Object.keys(other)) { if (object[key]) {} }',
        code: 'for (const key of Object.keys(other)) { if (object[key]) {} }',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: if (o[k]) {}',
        code: 'if (o[k]) {}',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: while (o[k]) {}',
        code: 'while (o[k]) {}',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: do {} while (o[k]);',
        code: 'do {} while (o[k]);',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: for (; o[k];) {}',
        code: 'for (; o[k];) {}',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: o[k] ? 1 : 2;',
        code: 'o[k] ? 1 : 2;',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: !o[k];',
        code: '!o[k];',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: !!o[k];',
        code: '!!o[k];',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: Boolean(o[k]);',
        code: 'Boolean(o[k]);',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: o[k] && run();',
        code: 'o[k] && run();',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: if (a && o[k]) {}',
        code: 'if (a && o[k]) {}',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: if (o?.[k]) {}',
        code: 'if (o?.[k]) {}',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: if (o[k]!) {}',
        code: 'if (o[k]!) {}',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: if (o[k] as boolean) {}',
        code: 'if (o[k] as boolean) {}',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: if (o[a + b]) {}',
        code: 'if (o[a + b]) {}',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: if (!g[k]) g[k] = [];',
        code: 'if (!g[k]) g[k] = [];',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: const o = {}; if (o[k]) {}',
        code: 'const o = {}; if (o[k]) {}',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: const o = Object.create(p); if (o[k]) {}',
        code: 'const o = Object.create(p); if (o[k]) {}',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: const o = new Foo(); if (o[k]) {}',
        code: 'const o = new Foo(); if (o[k]) {}',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: const o = 1; if (o[k]) {}',
        code: 'const o = 1; if (o[k]) {}',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      ...[
        'if (o[k] satisfies boolean) {}',
        'if (<string>o[k]) {}',
        'function f(Boolean) { kept[i] = Boolean(!kept[i]); }',
        'kept[i] = !!kept[i];',
        'kept[i] = !kept[j];',
        'kept[next()] = !kept[next()];',
        'kept[/a/][i] = !kept[/a/][i];',
        '({})[i] = !({})[i];',
        'a[i] ||= !a[i];',
        'class C extends P { t(k) { super[k] = !super[k]; } }',
      ].map((code) => ({
        code,
        filename: 'file.ts',
        errors: [{ messageId: 'dynamicExistence' as const }],
      })),
      ...[
        '/** @param {?Map<string, number>} c */ function r(c, k) { if (c[k]) {} }',
        '/** @param {Map<string, number>} c */ function r(c: Record<string, unknown>, k: string) { if (c[k]) {} }',
        '/** @param {Set<string>} other */ function r(c, k) { if (c[k]) {} }',
        '/** @returns {object} */ function read() {} if (read()[k]) {}',
      ].map((code) => ({
        code,
        filename: 'file.ts',
        errors: [{ messageId: 'dynamicExistence' as const }],
      })),
      {
        name: 'reports: if (k in o) {}',
        code: 'if (k in o) {}',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: const has = key in this.cache;',
        code: 'const has = key in this.cache;',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: let i = 0; i = next(); i++; if (o[i]) {}',
        code: 'let i = 0; i = next(); i++; if (o[i]) {}',
        errors: [{ messageId: 'dynamicExistence' }],
      },
      {
        name: 'reports: let k = "a"; if (o[k]) {}',
        code: 'let k = "a"; if (o[k]) {}',
        errors: [{ messageId: 'dynamicExistence' }],
      },
    ],
  },
);

typed.run(
  'no-computed-property-existence-check (typed)',
  noComputedPropertyExistenceCheck,
  {
    valid: [
      {
        name: 'allows: declare const a: number[]; declare const k: any; if (a[k]) {}',
        code: 'declare const a: number[]; declare const k: any; if (a[k]) {}',
        filename: 'file.ts',
      },
      {
        name: 'allows: declare const o: Record<string, number>; declare const i: number; if (o[i]) {}',
        code: 'declare const o: Record<string, number>; declare const i: number; if (o[i]) {}',
        filename: 'file.ts',
      },
      {
        name: 'allows: declare const o: Record<string, boolean>; declare const k: string; if (o[k]) {}',
        code: 'declare const o: Record<string, boolean>; declare const k: string; if (o[k]) {}',
        filename: 'file.ts',
      },
      {
        name: 'allows: declare const m: Map<string, number>; declare const k: string; if (k in m) {}',
        code: 'declare const m: Map<string, number>; declare const k: string; if (k in m) {}',
        filename: 'file.ts',
      },
    ],
    invalid: [
      {
        name: 'reports: declare const o: Record<string, number>; declare const k: string; if (o[k]) {}',
        code: 'declare const o: Record<string, number>; declare const k: string; if (o[k]) {}',
        filename: 'file.ts',
        errors: [{ messageId: 'dynamicExistence' }],
      },
    ],
  },
);
