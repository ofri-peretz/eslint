/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUselessOverride } from './no-useless-override';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-useless-override', noUselessOverride, {
  valid: [
    {
      name: 'silent: f(a) { return super.f(...a); }',
      code: 'class B extends A { f(a) { return super.f(...a); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: f(...[a]) { return super.f(...a); }',
      code: 'class B extends A { f(...[a]) { return super.f(...a); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: f(...args) { super.f(...args); }',
      code: 'class B extends A { f(...args) { super.f(...args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: f(...args) { return; }',
      code: 'class B extends A { f(...args) { return; } }',
      filename: 'a.js',
    },
    {
      name: 'silent: f(...args) { return x; }',
      code: 'class B extends A { f(...args) { return x; } }',
      filename: 'a.js',
    },
    {
      name: 'silent: f(...args) { return super.f?.(...args); }',
      code: 'class B extends A { f(...args) { return super.f?.(...args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: f(...args) { return super.f(...args, 1); }',
      code: 'class B extends A { f(...args) { return super.f(...args, 1); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: f(...args) { return super.f(args); }',
      code: 'class B extends A { f(...args) { return super.f(args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: f(...args) { return super.f(...other); }',
      code: 'class B extends A { f(...args) { return super.f(...other); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: f(...args) { return this.f(...args); }',
      code: 'class B extends A { f(...args) { return this.f(...args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: f(...args) { return helper(...args); }',
      code: 'class B extends A { f(...args) { return helper(...args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: f(...args) { return super.a.f(...args); }',
      code: 'class B extends A { f(...args) { return super.a.f(...args); } }',
      filename: 'a.js',
    },
    {
      name: "silent: ['constructor'](...args) { return super.constructor(...args); }",
      code: "class B extends A { ['constructor'](...args) { return super.constructor(...args); } }",
      filename: 'a.js',
    },
    {
      name: 'silent: static name(...args) { return super.name(...args); }',
      code: 'class B extends A { static name(...args) { return super.name(...args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: static length(...args) { return super.length(...args); }',
      code: 'class B extends A { static length(...args) { return super.length(...args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: [`r${x}`](...args) { return super[`r${x}`](...args); }',
      code: 'class B extends A { [`r${x}`](...args) { return super[`r${x}`](...args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: [a.b](...args) { return super[a.b](...args); }',
      code: 'class B extends A { [a.b](...args) { return super[a.b](...args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: [missing](...args) { return super.run(...args); }',
      code: 'class B extends A { [missing](...args) { return super.run(...args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: run(...args) { return super.run(...args); } run() {}',
      code: 'class B extends A { run(...args) { return super.run(...args); } run() {} }',
      filename: 'a.js',
    },
    {
      name: 'silent: run(...args) { return super.run(...args); } [x()]() {}',
      code: 'class B extends A { run(...args) { return super.run(...args); } [x()]() {} }',
      filename: 'a.js',
    },
    {
      name: "silent: let k = 'run'; ",
      code: "let k = 'run'; class B extends A { [k](...args) { return super.run(...args); } }",
      filename: 'a.js',
    },
    {
      name: 'silent: const a = b, b = a; ',
      code: 'const a = b, b = a; class B extends A { [a](...args) { return super.run(...args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: const { k } = x; ',
      code: 'const { k } = x; class B extends A { [k](...args) { return super.run(...args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: a loop constant has no initial value',
      code: 'for (const k of x) { class B extends A { [k](...args) { return super.run(...args); } } }',
      filename: 'a.js',
    },
    {
      name: 'allows an override that passes an extra argument',
      code: 'class B extends A { f(a) { return super.f(a, 1); } }',
    },
    {
      name: 'allows an override that reorders the arguments',
      code: 'class B extends A { f(a, b) { return super.f(b, a); } }',
    },
    {
      name: 'allows a parameterless override that drops the parent return value',
      code: 'class B extends A { f() { super.f(); } }',
    },
    {
      name: 'allows an async override of a possibly synchronous parent',
      code: 'class B extends A { async f() { return super.f(); } }',
    },
    {
      name: 'allows an override that changes visibility to protected',
      code: 'class B extends A { protected f() { return super.f(); } }',
    },
    {
      name: 'allows a constructor that does more than call super',
      code: 'class B extends A { constructor(a: string) { super(a); this.x(); } }',
    },
    {
      name: 'allows a constructor that declares a parameter property',
      code: 'class B extends A { constructor(private a: string) { super(a); } }',
    },
    {
      name: 'allows a method that calls a differently named parent method',
      code: 'class B extends A { f() { return super.g(); } }',
    },
    {
      name: 'allows an override that carries a doc comment',
      code: 'class B extends A { /** docs */ f() { return super.f(); } }',
    },
    {
      name: 'allows a static TypeScript override without type information',
      code: 'class B extends A { static f() { return super.f(); } }',
    },
    {
      name: 'silent: class B extends A { run(a) { return super.run(a); } }',
      code: 'class B extends A { run(a) { return super.run(a); } }',
    },
    {
      name: 'silent: class B { run(...args) { return super.run(...args); } }',
      code: 'class B { run(...args) { return super.run(...args); } }',
    },
    {
      name: 'silent: class B extends A { override run(...args) { return super.run(...args); } }',
      code: 'class B extends A { override run(...args) { return super.run(...args); } }',
    },
    {
      name: 'silent: class B extends A { f() { return super.f(); } }',
      code: 'class B extends A { f() { return super.f(); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: class B extends A { f(a, ...r) { return super.f(a, ...r); } }',
      code: 'class B extends A { f(a, ...r) { return super.f(a, ...r); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: class B extends A { constructor(a) { super(a); } }',
      code: 'class B extends A { constructor(a) { super(a); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: TypeScript without type information',
      code: 'class B extends A { f(...args) { return super.f(...args); } }',
    },
    {
      name: 'silent: an async forwarder',
      code: 'class B extends A { async run(...args) { return super.run(...args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: a generator forwarder',
      code: 'class B extends A { *run(...args) { return super.run(...args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: an annotated return type',
      code: 'class B extends A { run(...args): void { return super.run(...args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: a type parameter',
      code: 'class B extends A { run<T>(...args) { return super.run(...args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: an accessibility modifier',
      code: 'class B extends A { public run(...args) { return super.run(...args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: an optional method',
      code: 'class B extends A { run?(...args) { return super.run(...args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: a decorated method',
      code: 'class B extends A { @log run(...args) { return super.run(...args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: a decorated parameter',
      code: 'class B extends A { run(@log ...args) { return super.run(...args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: a shadowed `Symbol` key',
      code: 'const Symbol = registry; class B extends A { [Symbol.iterator](...args) { return super[Symbol.iterator](...args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: a computed Symbol member only running it can name',
      code: 'class B extends A { [Symbol[kind]](...args) { return super[Symbol[kind]](...args); } }',
      filename: 'a.js',
    },
    {
      name: 'silent: a computed const key that names another parent method',
      code: "const run = 'start'; class B extends A { [run](...args) { return super.run(...args); } }",
      filename: 'a.js',
    },
    {
      name: 'silent: a function declaration used as a key',
      code: 'function k() {} class B extends A { [k](...args) { return super.run(...args); } }',
      filename: 'a.js',
    },
    ...['a.tsx', 'a.mts', 'a.cts'].map((filename) => ({
      name: `silent: ${filename} without type information`,
      code: 'class B extends A { run(...args) { return super.run(...args); } }',
      filename,
    })),
  ],
  invalid: [
    {
      name: 'reports a JavaScript file whose name merely contains .ts',
      code: 'class B extends A { run(...args) { return super.run(...args); } }',
      filename: 'a.ts.js',
      errors: [{ messageId: 'uselessOverride' }],
    },
    {
      name: 'reports beside a computed field, which is not a method definition',
      code: 'class B extends A { [x()] = 1; run(...args) { return super.run(...args); } }',
      filename: 'a.js',
      errors: [{ messageId: 'uselessOverride' }],
    },
    {
      name: 'reports a well-known symbol spelled as a string subscript',
      code: "class B extends A { [Symbol['iterator']](...args) { return super[Symbol.iterator](...args); } }",
      filename: 'a.js',
      errors: [{ messageId: 'uselessOverride' }],
    },
    {
      name: 'reports: a template key',
      code: 'class B extends A { [`run`](...args) { return super.run(...args); } }',
      errors: [{ messageId: 'uselessOverride' }],
      filename: 'a.js',
    },
    {
      name: 'reports: a const key',
      code: "const k = 'run'; class B extends A { [k](...args) { return super.run(...args); } }",
      errors: [{ messageId: 'uselessOverride' }],
      filename: 'a.js',
    },
    {
      name: 'reports: a static `constructor` member',
      code: 'class B extends A { static constructor(...args) { return super.constructor(...args); } }',
      errors: [{ messageId: 'uselessOverride' }],
      filename: 'a.js',
    },
    {
      name: 'reports: a member beside other members',
      code: 'class B extends A { p = 1; constructor() { super(); } static run() {} other() {} run(...args) { return super.run(...args); } }',
      errors: [{ messageId: 'uselessOverride' }],
      filename: 'a.js',
    },
    {
      name: 'reports: class B extends A { f(...args) { return super.f(...args); } }',
      code: 'class B extends A { f(...args) { return super.f(...args); } }',
      filename: 'a.js',
      errors: [{ messageId: 'uselessOverride' }],
    },
    {
      name: 'reports: class B extends A { static run(...args) { return super["run"](...args); } }',
      code: 'class B extends A { static run(...args) { return super["run"](...args); } }',
      filename: 'a.js',
      errors: [{ messageId: 'uselessOverride' }],
    },
    {
      name: 'reports: class B extends A { [Symbol.iterator](...args) { return super[Symbol.iterator](...args); } }',
      code: 'class B extends A { [Symbol.iterator](...args) { return super[Symbol.iterator](...args); } }',
      filename: 'a.js',
      errors: [{ messageId: 'uselessOverride' }],
    },
    {
      name: 'reports: a TypeScript override with the parent signature',
      code: 'class A { f(...args: number[]) { return args; } } class B extends A { override f(...args: number[]) { return super.f(...args); } }',
      filename: 'file.ts',
      languageOptions: {
        parserOptions: {
          projectService: { allowDefaultProject: ['*.ts'] },
          tsconfigRootDir: import.meta.dirname + '/../../..',
        },
      },
      errors: [{ messageId: 'uselessOverride' }],
    },
  ],
});

new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      projectService: { allowDefaultProject: ['*.ts*'] },
      tsconfigRootDir: import.meta.dirname + '/../../..',
    },
  },
}).run('no-useless-override with type information', noUselessOverride, {
  valid: [
    {
      name: 'silent: a private parent member',
      code: 'class A { private f(...args: number[]) {} } class B extends A { f(...args: number[]) { return super.f(...args); } }',
    },
    {
      name: 'silent: a protected parent member',
      code: 'class A { protected f(...args: number[]) {} } class B extends A { f(...args: number[]) { return super.f(...args); } }',
    },
    {
      name: 'silent: an overloaded parent',
      code: 'class A { f(...args: number[]): void; f(...args: string[]): void; f(...args: any[]) {} } class B extends A { f(...args: number[]) { return super.f(...args); } }',
    },
    {
      name: 'silent: a generic parent',
      code: 'class A { f<T>(...args: T[]) {} } class B extends A { f(...args: number[]) { return super.f(...args); } }',
    },
    {
      name: 'silent: a parent without a rest parameter',
      code: 'class A { f(args: number) {} } class B extends A { f(...args: number[]) { return super.f(...args); } }',
    },
    {
      name: 'silent: a parent with a parameter before the rest',
      code: 'class A { f(a: number, ...args: number[]) {} } class B extends A { f(...args: number[]) { return super.f(...args); } }',
    },
    {
      name: 'silent: a parent property, not a method',
      code: 'class A { f!: (...args: number[]) => void; } class B extends A { f(...args: number[]) { return super.f(...args); } }',
    },
    {
      name: 'silent: no such parent member',
      code: 'class A {} class B extends A { f(...args: number[]) { return super.f(...args); } }',
    },
    {
      name: 'silent: a narrower parameter type',
      code: 'class A { f(...args: unknown[]) {} } class B extends A { f(...args: number[]) { return super.f(...args); } }',
    },
  ],
  invalid: [],
});
