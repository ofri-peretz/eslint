/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUselessDeleteCheck } from '../../rules/maintainability/no-useless-delete-check';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-useless-delete-check', noUselessDeleteCheck, {
  valid: [
    {
      name: 'a guard with an else branch',
      code: 'const m = new Map(); if (m.has(k)) m.delete(k); else f();',
    },
    {
      name: 'a guarded block with more than one statement',
      code: 'const m = new Map(); if (m.has(k)) { m.delete(k); f(); }',
    },
    {
      name: 'an empty guarded block',
      code: 'const m = new Map(); if (m.has(k)) {}',
    },
    {
      name: 'a guarded statement that is not an expression',
      code: 'const m = new Map(); if (m.has(k)) return;',
    },
    {
      name: 'a unary that is not delete',
      code: 'const o = {}; if ("a" in o) !o.a;',
    },
    {
      name: 'a map that is a parameter may be a user class',
      code: 'function f(m, k) { if (m.has(k)) m.delete(k); }',
    },
    {
      name: 'a let map may be reassigned',
      code: 'let m = new Map(); if (m.has(k)) m.delete(k);',
    },
    {
      name: 'a const bound to a call',
      code: 'const m = make(); if (m.has(k)) m.delete(k);',
    },
    {
      name: 'a const bound to a non-collection class',
      code: 'const m = new Cache(); if (m.has(k)) m.delete(k);',
    },
    {
      name: 'a const bound to a member class',
      code: 'const m = new ns.Map(); if (m.has(k)) m.delete(k);',
    },
    {
      name: 'a user class named Map',
      code: 'class Map { has() {} delete() {} } const m = new Map(); if (m.has(k)) m.delete(k);',
    },
    {
      name: 'a destructured const',
      code: 'const [m] = [new Map()]; if (m.has(k)) m.delete(k);',
    },
    {
      name: 'a for-of const has no initialiser',
      code: 'for (const m of maps) { if (m.has(k)) m.delete(k); }',
    },
    {
      name: 'an undeclared receiver',
      code: 'if (m.has(k)) m.delete(k);',
    },
    {
      name: 'a redeclared var',
      code: 'var m = new Map(); var m = new Map(); if (m.has(k)) m.delete(k);',
    },
    {
      name: 'different receivers',
      code: 'const a = new Map(), b = new Map(); if (a.has(k)) b.delete(k);',
    },
    {
      name: 'different keys',
      code: 'const m = new Map(); if (m.has(a)) m.delete(b);',
    },
    {
      name: 'a call as the key may run twice',
      code: 'const m = new Map(); if (m.has(f())) m.delete(f());',
    },
    {
      name: 'a literal against an identifier key',
      code: "const m = new Map(); if (m.has(k)) m.delete('a');",
    },
    {
      name: 'a literal against an identifier delete key',
      code: "const m = new Map(); if (m.has('a')) m.delete(k);",
    },
    {
      name: 'a plain call as the delete',
      code: 'const m = new Map(); if (m.has(k)) f(k);',
    },
    {
      name: 'different literals',
      code: "const m = new Map(); if (m.has('a')) m.delete('b');",
    },
    {
      name: 'a regular expression key is a new object each time',
      code: 'const m = new Map(); if (m.has(/a/)) m.delete(/a/);',
    },
    {
      name: 'a literal against a call key',
      code: "const m = new Map(); if (m.has('a')) m.delete(f());",
    },
    {
      name: 'two arguments to delete',
      code: 'const m = new Map(); if (m.has(k)) m.delete(k, x);',
    },
    {
      name: 'a spread argument',
      code: 'const m = new Map(); if (m.has(k)) m.delete(...ks);',
    },
    {
      name: 'a wrapped receiver may change the available methods',
      code: 'const m = new Map(); if ((m as Foo).has(k)) (m as Foo).delete(k);',
    },
    {
      name: 'a member receiver',
      code: 'const o = { m: new Map() }; if (o.m.has(k)) o.m.delete(k);',
    },
    {
      name: 'a computed method name is not static',
      code: 'const m = new Map(); if (m[a](k)) m.delete(k);',
    },
    {
      name: 'a string subscript on a different method',
      code: "const m = new Map(); if (m['get'](k)) m.delete(k);",
    },
    {
      name: 'a plain call instead of a method',
      code: 'const m = new Map(); if (has(k)) m.delete(k);',
    },
    {
      name: 'optional chaining on the check',
      code: 'const m = new Map(); if (m?.has(k)) m.delete(k);',
    },
    {
      name: 'optional chaining on the delete',
      code: 'const m = new Map(); if (m.has(k)) m?.delete(k);',
    },
    {
      name: 'the check is not a call',
      code: 'const m = new Map(); if (m) m.delete(k);',
    },
    {
      name: 'an object guard that is not an in check',
      code: 'const o = {}; if (k === o) delete o.k;',
    },
    {
      name: 'delete of a call result',
      code: 'const o = {}; if ("a" in o) delete f();',
    },
    {
      name: 'in against a member object',
      code: 'const o = { p: {} }; if ("a" in o.p) delete o.p.a;',
    },
    {
      name: 'delete from a member object',
      code: 'const o = {}; if ("a" in o) delete o.p.a;',
    },
    {
      name: 'a different object',
      code: 'const o = {}, p = {}; if ("a" in o) delete p.a;',
    },
    {
      name: 'an object that is a parameter may be a Proxy',
      code: 'function f(o) { if ("a" in o) delete o.a; }',
    },
    {
      name: 'an object with a custom prototype may be a Proxy',
      code: 'const o = { __proto__: p }; if ("a" in o) delete o.a;',
    },
    {
      name: 'a const bound to a call',
      code: 'const o = make(); if ("a" in o) delete o.a;',
    },
    {
      name: 'a different property',
      code: 'const o = {}; if ("a" in o) delete o.b;',
    },
    {
      name: 'a number key does not name a static string',
      code: 'const o = {}; if (1 in o) delete o[1];',
    },
    {
      name: 'a variable key without a declared primitive type',
      code: 'function f(k) { const o = {}; if (k in o) delete o[k]; }',
    },
    {
      name: 'a variable key typed as an object may run toString twice',
      code: 'function f(k: object) { const o = {}; if (k in o) delete o[k]; }',
    },
    {
      name: 'an undeclared variable key',
      code: 'const o = {}; if (k in o) delete o[k];',
    },
    {
      name: 'a literal key against a variable delete',
      code: 'function f(k: string) { const o = {}; if ("a" in o) delete o[k]; }',
    },
    {
      name: 'a variable key against a call delete',
      code: 'function f(k: string) { const o = {}; if (k in o) delete o[g()]; }',
    },
    {
      name: 'different variable keys',
      code: 'function f(k: string, j: string) { const o = {}; if (k in o) delete o[j]; }',
    },
    {
      name: 'a private name check is not a string key',
      code: 'class A { #p = 1; f(o) { const x = {}; if (#p in x) delete x.p; } }',
    },
  ],
  invalid: [
    {
      name: 'Map has/delete',
      code: 'const m = new Map(); if (m.has(k)) m.delete(k);',
      errors: [
        { messageId: 'uselessDeleteCheck', line: 1, column: 26, endColumn: 34 },
      ],
    },
    {
      name: 'Set with a block',
      code: 'const s = new Set(); if (s.has(k)) { s.delete(k); }',
      errors: [{ messageId: 'uselessDeleteCheck' }],
    },
    {
      name: 'WeakMap',
      code: 'const m = new WeakMap(); if (m.has(k)) m.delete(k);',
      errors: [{ messageId: 'uselessDeleteCheck' }],
    },
    {
      name: 'WeakSet',
      code: 'const m = new WeakSet(); if (m.has(k)) m.delete(k);',
      errors: [{ messageId: 'uselessDeleteCheck' }],
    },
    {
      name: 'string literal keys',
      code: "const m = new Map(); if (m.has('a')) m.delete('a');",
      errors: [{ messageId: 'uselessDeleteCheck' }],
    },
    {
      name: 'number literal keys',
      code: 'const m = new Map(); if (m.has(1)) m.delete(1);',
      errors: [{ messageId: 'uselessDeleteCheck' }],
    },
    {
      name: 'a string subscript on both methods',
      code: "const m = new Map(); if (m['has'](k)) m['delete'](k);",
      errors: [{ messageId: 'uselessDeleteCheck' }],
    },
    {
      name: 'type assertions around the calls and the key',
      code: 'const m = new Map() as Map<string, number>; if (m.has(k as string) as boolean) m.delete(k!);',
      errors: [{ messageId: 'uselessDeleteCheck' }],
    },
    {
      name: 'a comment between the check and the delete',
      code: 'const m = new Map(); if (m.has(k)) /* gone */ m.delete(k);',
      errors: [{ messageId: 'uselessDeleteCheck' }],
    },
    {
      name: 'a type assertion around the delete call',
      code: 'const m = new Map(); if (m.has(k)) (m.delete(k) as boolean);',
      errors: [{ messageId: 'uselessDeleteCheck' }],
    },
    {
      name: 'a parameter key inside a function',
      code: 'const m = new Map(); function f(k) { if (m.has(k)) m.delete(k); }',
      errors: [{ messageId: 'uselessDeleteCheck' }],
    },
    {
      name: 'object with a static key',
      code: "const o = { a: 1 }; if ('a' in o) delete o.a;",
      errors: [{ messageId: 'uselessDeleteCheck' }],
    },
    {
      name: 'object with a string subscript delete',
      code: "const o = { a: 1 }; if ('a' in o) delete o['a'];",
      errors: [{ messageId: 'uselessDeleteCheck' }],
    },
    {
      name: 'object with a template key',
      code: 'const o = {}; if (`a` in o) { delete o.a; }',
      errors: [{ messageId: 'uselessDeleteCheck' }],
    },
    {
      name: 'object with a spread and a computed key',
      code: "const o = { ...base, ['x']: 1 }; if ('x' in o) delete o.x;",
      errors: [{ messageId: 'uselessDeleteCheck' }],
    },
    {
      name: 'object with a string-typed variable key',
      code: 'function f(k: string) { const o = {}; if (k in o) delete o[k]; }',
      errors: [{ messageId: 'uselessDeleteCheck' }],
    },
    {
      name: 'object with a number-typed variable key',
      code: 'function f(k: number) { const o = {}; if (k in o) delete o[k]; }',
      errors: [{ messageId: 'uselessDeleteCheck' }],
    },
    {
      name: 'object wrapped by a type assertion',
      code: "const o = {} as Record<string, number>; if (('a' in o) as boolean) delete o.a!;",
      errors: [{ messageId: 'uselessDeleteCheck' }],
    },
  ],
});
