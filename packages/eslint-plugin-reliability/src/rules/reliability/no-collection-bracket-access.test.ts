/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noCollectionBracketAccess } from './no-collection-bracket-access';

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

ruleTester.run('no-collection-bracket-access', noCollectionBracketAccess, {
  valid: [
    {
      name: 'a conditional key naming a member on the second branch may be a real member',
      code: "const m = new Map(); m[flag ? 'a' : 'get'];",
    },
    {
      name: 'a well-known symbol read with brackets is a member, like Symbol.iterator',
      code: "const m = new Map(); m[Symbol['iterator']];",
    },
    { name: 'allows: o[k];', code: 'o[k];' },
    {
      name: 'allows: const m = new Map(); m.get(k);',
      code: 'const m = new Map(); m.get(k);',
    },
    {
      name: 'allows: const m = new Map(); m["size"];',
      code: 'const m = new Map(); m["size"];',
    },
    {
      name: 'allows: const m = new Map(); m[`get`](k);',
      code: 'const m = new Map(); m[`get`](k);',
    },
    {
      name: 'allows: const m = new Map(); m[Symbol.iterator]();',
      code: 'const m = new Map(); m[Symbol.iterator]();',
    },
    {
      name: 'allows: const m = new Map(); m[a ? "get" : "has"](k);',
      code: 'const m = new Map(); m[a ? "get" : "has"](k);',
    },
    {
      name: 'allows: const m = new Map(); m[a || "get"];',
      code: 'const m = new Map(); m[a || "get"];',
    },
    {
      name: 'allows: const k = "set"; const m = new Map(); m[k];',
      code: 'const k = "set"; const m = new Map(); m[k];',
    },
    {
      name: 'allows: const s = new Uint8Array(); s[0];',
      code: 'const s = new Uint8Array(); s[0];',
    },
    {
      name: 'allows: const Map = q; const m = new Map(); m[k];',
      code: 'const Map = q; const m = new Map(); m[k];',
    },
    {
      name: 'allows: let m = new Map(); m = {}; m[k];',
      code: 'let m = new Map(); m = {}; m[k];',
    },
    {
      name: 'allows: function f(m) { m[k]; }',
      code: 'function f(m) { m[k]; }',
    },
    {
      name: 'allows: function f(m: Rec) { m[k]; }',
      code: 'function f(m: Rec) { m[k]; }',
    },
    {
      name: 'allows: const m = load(); m[k];',
      code: 'const m = load(); m[k];',
    },
    {
      name: 'allows: const m = new Map(); m[a ? "get" : "zzz"];',
      code: 'const m = new Map(); m[a ? "get" : "zzz"];',
    },
    {
      name: 'allows: const m = new Map(); m[(run(), k)];',
      code: 'const m = new Map(); m[(run(), k)];',
    },
    {
      name: 'allows: const m = new Map(); (c ? m : other)[k];',
      code: 'const m = new Map(); (c ? m : other)[k];',
    },
    {
      name: 'allows: class A extends Map {} const m = new A(); m[k];',
      code: 'class A extends Map {} const m = new A(); m[k];',
    },
  ],
  invalid: [
    {
      name: 'a conditional key naming no member on either branch is an entry read',
      code: "const m = new Map(); m[flag ? 'a' : 'b'];",
      errors: [{ messageId: 'bracketAccess' }],
    },
    ...[
      'const m = new Map(); m[(0, k)];',
      'const m = new Map(); m[a, (b, c)];',
      'const m = new Map(); (c ? m : m)["foo"] = 1;',
    ].map((code) => ({
      code,
      errors: [{ messageId: 'bracketAccess' as const }],
    })),
    {
      name: 'reports: const m = new Map(); m[k];',
      code: 'const m = new Map(); m[k];',
      errors: [{ messageId: 'bracketAccess' }],
    },
    {
      name: 'reports: const m = new Map(); m["a"] = 1;',
      code: 'const m = new Map(); m["a"] = 1;',
      errors: [{ messageId: 'bracketAccess' }],
    },
    {
      name: 'reports: const m = new Map(); delete m[k];',
      code: 'const m = new Map(); delete m[k];',
      errors: [{ messageId: 'bracketAccess' }],
    },
    {
      name: 'reports: const m = new Map(); m[0];',
      code: 'const m = new Map(); m[0];',
      errors: [{ messageId: 'bracketAccess' }],
    },
    {
      name: 'reports: const m = new Map(); m?.["a"];',
      code: 'const m = new Map(); m?.["a"];',
      errors: [{ messageId: 'bracketAccess' }],
    },
    {
      name: 'reports: const m = new Map(); m[Symbol.foo];',
      code: 'const m = new Map(); m[Symbol.foo];',
      errors: [{ messageId: 'bracketAccess' }],
    },
    {
      name: 'reports: const m = new Map(); m[other.iterator];',
      code: 'const m = new Map(); m[other.iterator];',
      errors: [{ messageId: 'bracketAccess' }],
    },
    {
      name: 'reports: const m = new Map(); m[Symbol.for];',
      code: 'const m = new Map(); m[Symbol.for];',
      errors: [{ messageId: 'bracketAccess' }],
    },
    {
      name: 'reports: const m = new Map(); m[a || k];',
      code: 'const m = new Map(); m[a || k];',
      errors: [{ messageId: 'bracketAccess' }],
    },
    {
      name: 'reports: const s = new Set(); s[k] = true;',
      code: 'const s = new Set(); s[k] = true;',
      errors: [{ messageId: 'bracketAccess' }],
    },
    {
      name: 'reports: const s = new WeakMap(); s[k];',
      code: 'const s = new WeakMap(); s[k];',
      errors: [{ messageId: 'bracketAccess' }],
    },
    {
      name: 'reports: let s = new WeakSet(); s[k];',
      code: 'let s = new WeakSet(); s[k];',
      errors: [{ messageId: 'bracketAccess' }],
    },
    {
      name: 'reports: let m: Map<string, number>; m[k];',
      code: 'let m: Map<string, number>; m[k];',
      errors: [{ messageId: 'bracketAccess' }],
    },
    {
      name: 'reports: function f(m: ReadonlySet<string>) { m["a"]; }',
      code: 'function f(m: ReadonlySet<string>) { m["a"]; }',
      errors: [{ messageId: 'bracketAccess' }],
    },
    {
      name: 'reports: new globalThis.Map()[k];',
      code: 'new globalThis.Map()[k];',
      errors: [{ messageId: 'bracketAccess' }],
    },
  ],
});

typed.run('no-collection-bracket-access (typed)', noCollectionBracketAccess, {
  valid: [
    {
      name: 'allows: declare const m: Map<string, number>; declare const k: "get" | "set"; m[k];',
      code: 'declare const m: Map<string, number>; declare const k: "get" | "set"; m[k];',
      filename: 'file.ts',
    },
    {
      name: 'allows: declare const m: Map<string, number>; declare const k: typeof Symbol.iterator; m[k];',
      code: 'declare const m: Map<string, number>; declare const k: typeof Symbol.iterator; m[k];',
      filename: 'file.ts',
    },
    {
      name: 'allows: declare const m: Map<string, number> & { x: 1 }; m["x"];',
      code: 'declare const m: Map<string, number> & { x: 1 }; m["x"];',
      filename: 'file.ts',
    },
    {
      name: 'allows: declare const m: any; m["a"];',
      code: 'declare const m: any; m["a"];',
      filename: 'file.ts',
    },
    {
      name: 'allows: declare const m: Map<string, number> | Set<string>; m["a"];',
      code: 'declare const m: Map<string, number> | Set<string>; m["a"];',
      filename: 'file.ts',
    },
    {
      name: 'allows: declare const m: Record<string, number>; m["a"];',
      code: 'declare const m: Record<string, number>; m["a"];',
      filename: 'file.ts',
    },
  ],
  invalid: [
    {
      name: 'reports: declare const c: { m: Map<string, number> }; c.m["foo"] = 1;',
      code: 'declare const c: { m: Map<string, number> }; c.m["foo"] = 1;',
      filename: 'file.ts',
      errors: [{ messageId: 'bracketAccess' }],
    },
    {
      name: 'reports: declare const m: ReadonlyMap<string, number>; declare const k: string; m[k];',
      code: 'declare const m: ReadonlyMap<string, number>; declare const k: string; m[k];',
      filename: 'file.ts',
      errors: [{ messageId: 'bracketAccess' }],
    },
    {
      name: 'reports: declare const m: Map<string, number> | undefined; m?.["a"];',
      code: 'declare const m: Map<string, number> | undefined; m?.["a"];',
      filename: 'file.ts',
      errors: [{ messageId: 'bracketAccess' }],
    },
  ],
});
