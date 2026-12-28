/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noInvalidArgumentCount } from './no-invalid-argument-count';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-invalid-argument-count', noInvalidArgumentCount, {
  valid: [
    {
      name: "allows: const f: (a: string, b: string) => void = (a) => {}; f('1', '2');",
      code: "const f: (a: string, b: string) => void = (a) => {}; f('1', '2');",
    },
    {
      name: 'allows: const f = (a) => {}; (f as (a: string, b: string) => void)(1, 2);',
      code: 'const f = (a) => {}; (f as (a: string, b: string) => void)(1, 2);',
    },
    {
      name: 'allows: const s = { f: (a) => a }; const g = () => 1; (g as typeof s.f)(1, 2);',
      code: 'const s = { f: (a) => a }; const g = () => 1; (g as typeof s.f)(1, 2);',
    },
    {
      name: 'allows: const f = (...a) => a; switch (f(1, 2)) { case 0: const f = (a) => a; break; }',
      code: 'const f = (...a) => a; switch (f(1, 2)) { case 0: const f = (a) => a; break; }',
    },
    {
      name: 'allows: const f = (...a) => a; function read(v = f(1, 2)) { const f = (a) => a; return v; }',
      code: 'const f = (...a) => a; function read(v = f(1, 2)) { const f = (a) => a; return v; }',
    },
    {
      name: 'allows: let f: typeof f; f(1, 2);',
      code: 'let f: typeof f; f(1, 2);',
    },
    {
      name: 'allows: parseInt(v); parseInt(v, 10);',
      code: 'parseInt(v); parseInt(v, 10);',
    },
    {
      name: 'allows: foo(1); foo.bar(1); new foo(1);',
      code: 'foo(1); foo.bar(1); new foo(1);',
    },
    {
      name: 'allows: foo[key](1); Math[key](1, 2); this.abs(1, 2);',
      code: 'foo[key](1); Math[key](1, 2); this.abs(1, 2);',
    },
    {
      name: 'allows: Reflect.get(...a); Reflect.get(t, k, r, ...a); new Set(v, ...a);',
      code: 'Reflect.get(...a); Reflect.get(t, k, r, ...a); new Set(v, ...a);',
    },
    {
      name: 'allows: const Math = X; Math.abs(1, 2);',
      code: 'const Math = X; Math.abs(1, 2);',
    },
    {
      name: 'allows: const globalThis = X; globalThis.Math.abs(1, 2);',
      code: 'const globalThis = X; globalThis.Math.abs(1, 2);',
    },
    { name: 'allows: Math?.abs(1);', code: 'Math?.abs(1);' },
    {
      name: 'allows: createImageBitmap(a); createImageBitmap(a, b, c, d, e);',
      code: 'createImageBitmap(a); createImageBitmap(a, b, c, d, e);',
    },
    {
      name: 'allows: new Proxy({}, { get: (...x) => x });',
      code: 'new Proxy({}, { get: (...x) => x });',
    },
    {
      name: 'allows: function f(a, b) {} f(); f(1, 2);',
      code: 'function f(a, b) {} f(); f(1, 2);',
    },
    {
      name: 'allows: function f(a, ...r) {} f(1, 2, 3);',
      code: 'function f(a, ...r) {} f(1, 2, 3);',
    },
    {
      name: 'allows: function f(a, b) {} f(1, 2, 3, ...r);',
      code: 'function f(a, b) {} f(1, 2, 3, ...r);',
    },
    {
      name: 'allows: function f() { return arguments.length; } f(1);',
      code: 'function f() { return arguments.length; } f(1);',
    },
    {
      name: 'allows: function f() { return () => arguments; } f(1);',
      code: 'function f() { return () => arguments; } f(1);',
    },
    {
      name: 'allows: let f = (a) => a; f = (...x) => x; f(1, 2);',
      code: 'let f = (a) => a; f = (...x) => x; f(1, 2);',
    },
    {
      name: 'allows: function f(a) {} f = g; f(1, 2);',
      code: 'function f(a) {} f = g; f(1, 2);',
    },
    {
      name: 'allows: const f = c ? (a) => a : b; f(1, 2);',
      code: 'const f = c ? (a) => a : b; f(1, 2);',
    },
    {
      name: 'allows: const {f} = x; f(1, 2);',
      code: 'const {f} = x; f(1, 2);',
    },
    {
      name: 'allows: import f from "f"; f(1, 2);',
      code: 'import f from "f"; f(1, 2);',
    },
    {
      name: 'allows: function f(a: string): void; function f(a: string, b?: number) {} f("a", 1);',
      code: 'function f(a: string): void; function f(a: string, b?: number) {} f("a", 1);',
    },
    {
      name: 'allows: declare function f(a: string): void; f("a", 1);',
      code: 'declare function f(a: string): void; f("a", 1);',
    },
    {
      name: 'allows: const f: (a: string, b: string) => void = (a) => {}; f("a", "b");',
      code: 'const f: (a: string, b: string) => void = (a) => {}; f("a", "b");',
    },
    {
      name: 'allows: const f: Parser = (a) => {}; f("a", "b");',
      code: 'const f: Parser = (a) => {}; f("a", "b");',
    },
    {
      name: 'allows: const f = (a) => {}; (f as any)(1, 2);',
      code: 'const f = (a) => {}; (f as any)(1, 2);',
    },
    {
      name: 'allows: function f(this: void, a: string) {} f("a");',
      code: 'function f(this: void, a: string) {} f("a");',
    },
    {
      name: 'allows: const x: any = 1; let f; f(1);',
      code: 'const x: any = 1; let f; f(1);',
    },
    { name: 'allows: f(1, 2); var f;', code: 'f(1, 2); var f;' },
    { name: 'allows: f(1); function g() {}', code: 'f(1); function g() {}' },
  ],
  invalid: [
    {
      name: 'reports: const f: (a: number) => number = () => 1; f!(2, 3);',
      code: 'const f: (a: number) => number = () => 1; f!(2, 3);',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: type F = (a: number) => number; const f = (() => 1) as F; f(2, 3);',
      code: 'type F = (a: number) => number; const f = (() => 1) as F; f(2, 3);',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: const g = (a) => a; const f = () => 1; ((f satisfies Function) as typeof g)(2, 3);',
      code: 'const g = (a) => a; const f = () => 1; ((f satisfies Function) as typeof g)(2, 3);',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: new (globalThis?.Set)(a, b);',
      code: 'new (globalThis?.Set)(a, b);',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: function f(a) {} function read(v = f(1, 2)) {}',
      code: 'function f(a) {} function read(v = f(1, 2)) {}',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: console.timeStamp(a, b, c, d, e, f, g);',
      code: 'console.timeStamp(a, b, c, d, e, f, g);',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: decodeURIComponent();',
      code: 'decodeURIComponent();',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: parseInt();',
      code: 'parseInt();',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: parseInt(a, b, c);',
      code: 'parseInt(a, b, c);',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: Math.abs(1, 2);',
      code: 'Math.abs(1, 2);',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: Math["abs"]();',
      code: 'Math["abs"]();',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: globalThis.Math.abs(1, 2);',
      code: 'globalThis.Math.abs(1, 2);',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: window.alert(1, 2);',
      code: 'window.alert(1, 2);',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: Object.assign();',
      code: 'Object.assign();',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: createImageBitmap(a, b, c);',
      code: 'createImageBitmap(a, b, c);',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: new Proxy(a);',
      code: 'new Proxy(a);',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: new Set(a, b);',
      code: 'new Set(a, b);',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: Math.random(1, ...x);',
      code: 'Math.random(1, ...x);',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: function f(a) {} f(1, 2);',
      code: 'function f(a) {} f(1, 2);',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: const f = (a, b) => {}; f(1, 2, 3);',
      code: 'const f = (a, b) => {}; f(1, 2, 3);',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: const f = function () {}; f(1);',
      code: 'const f = function () {}; f(1);',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: (function (a) {})(1, 2);',
      code: '(function (a) {})(1, 2);',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: (() => 1)(2);',
      code: '(() => 1)(2);',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: function f(this: void, a: string) {} f("a", "b");',
      code: 'function f(this: void, a: string) {} f("a", "b");',
      errors: [{ messageId: 'argumentCount' }],
    },
  ],
});

ruleTester.run('no-invalid-argument-count (edges)', noInvalidArgumentCount, {
  valid: [],
  invalid: [
    {
      name: 'reports: a case-local function does not hide the discriminant callee',
      code: 'function f(a) {} function w() { switch (f(1, 2)) { case 0: function f() {} } }',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'reports: a body function does not hide the callee of a parameter default',
      code: 'function f(a) {} function w(x = f(1, 2)) { function f() {} return f; }',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'skips a body declaration a parameter default cannot see',
      code: 'function f(a) {} function g(x = f(1, 2)) { function f(a, b, c) {} }',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'climbs past scopes that do not declare the name',
      code: 'function f(a) {} function outer() { function g(x = f(1, 2)) { function f(a, b, c) {} } }',
      errors: [{ messageId: 'argumentCount' }],
    },
    {
      name: 'sees through satisfies',
      code: '(((a) => a) satisfies unknown)(1, 2);',
      errors: [{ messageId: 'argumentCount' }],
    },
  ],
});
