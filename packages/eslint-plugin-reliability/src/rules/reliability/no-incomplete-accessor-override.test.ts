/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noIncompleteAccessorOverride } from './no-incomplete-accessor-override';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run(
  'no-incomplete-accessor-override',
  noIncompleteAccessorOverride,
  {
    valid: [
      {
        name: 'an undeclared base class cannot be inspected',
        code: 'class A extends Nowhere { get x() { return 1; } }',
      },
      {
        name: 'a base class name that is reassigned is unknown',
        code: 'class B { set x(v) {} } B = C; class A extends B { get x() { return 1; } }',
      },
      {
        name: 'a base class destructured from a module object is unknown',
        code: 'const { B } = mods; class A extends B { get x() { return 1; } }',
      },
      {
        name: "allows: class A { get ['constructor']() { return 1; } } class B extends A { set ['constructor'](v) {} }",
        code: "class A { get ['constructor']() { return 1; } } class B extends A { set ['constructor'](v) {} }",
      },
      {
        name: 'allows: class A { declare accessor v: number; } class B extends A { set v(x: number) {} }',
        code: 'class A { declare accessor v: number; } class B extends A { set v(x: number) {} }',
      },
      {
        name: 'allows: class A { get v() { return 1; } }',
        code: 'class A { get v() { return 1; } }',
      },
      {
        name: 'allows: class B { get v() { return 1; } set v(x) {} } class A extends B { get v() { return 2; } set v(x) {} }',
        code: 'class B { get v() { return 1; } set v(x) {} } class A extends B { get v() { return 2; } set v(x) {} }',
      },
      {
        name: 'allows: class B { get v() { return 1; } set v(x) {} } class A extends B { v() {} }',
        code: 'class B { get v() { return 1; } set v(x) {} } class A extends B { v() {} }',
      },
      {
        name: 'allows: class B { get v() { return 1; } set v(x) {} } class A extends B { get other() { return 1; } }',
        code: 'class B { get v() { return 1; } set v(x) {} } class A extends B { get other() { return 1; } }',
      },
      {
        name: 'allows: class B { get v() { return 1; } set v(x) {} } class A extends B { v = 1; get v() { return 1; } }',
        code: 'class B { get v() { return 1; } set v(x) {} } class A extends B { v = 1; get v() { return 1; } }',
      },
      {
        name: 'allows: class B { get v() { return 1; } set v(x) {} } class A extends B { get [key]() { return 1; } }',
        code: 'class B { get v() { return 1; } set v(x) {} } class A extends B { get [key]() { return 1; } }',
      },
      {
        name: 'allows: class B { get v() { return 1; } set v(x) {} } class A extends B { get #v() { return 1; } }',
        code: 'class B { get v() { return 1; } set v(x) {} } class A extends B { get #v() { return 1; } }',
      },
      {
        name: 'allows: class B { get v() { return 1; } set v(x) {} } class A extends B { get v() { return 1; } [key]() {} }',
        code: 'class B { get v() { return 1; } set v(x) {} } class A extends B { get v() { return 1; } [key]() {} }',
      },
      {
        name: 'allows: class B { get v() { return 1; } set v(x) {} } @d class A extends B { get v() { return 1; } }',
        code: 'class B { get v() { return 1; } set v(x) {} } @d class A extends B { get v() { return 1; } }',
      },
      {
        name: 'allows: declare class B { get v(): number; set v(x: number); } class A extends B { get v() { return 1; } }',
        code: 'declare class B { get v(): number; set v(x: number); } class A extends B { get v() { return 1; } }',
      },
      {
        name: 'allows: import B from "b"; class A extends B { get v() { return 1; } }',
        code: 'import B from "b"; class A extends B { get v() { return 1; } }',
      },
      {
        name: 'allows: let B = class { set v(x) {} }; class A extends B { get v() { return 1; } }',
        code: 'let B = class { set v(x) {} }; class A extends B { get v() { return 1; } }',
      },
      {
        name: 'allows: class B { get v() { return 1; } } class A extends B { get v() { return 2; } }',
        code: 'class B { get v() { return 1; } } class A extends B { get v() { return 2; } }',
      },
      {
        name: 'allows: class B { set v(x) {} } class M extends B { v() {} } class A extends M { get v() { return 2; } }',
        code: 'class B { set v(x) {} } class M extends B { v() {} } class A extends M { get v() { return 2; } }',
      },
      {
        name: 'allows: class B { set v(x) {} v = 1; } class A extends B { get v() { return 2; } }',
        code: 'class B { set v(x) {} v = 1; } class A extends B { get v() { return 2; } }',
      },
      {
        name: 'allows: class B { static set v(x) {} } class A extends B { get v() { return 2; } }',
        code: 'class B { static set v(x) {} } class A extends B { get v() { return 2; } }',
      },
      {
        name: 'allows: class B { set name(x) {} static set name(x) {} } class A extends B { static get name() { return 2; } }',
        code: 'class B { set name(x) {} static set name(x) {} } class A extends B { static get name() { return 2; } }',
      },
      {
        name: 'allows: class B { set [Symbol.iterator](x) {} } class A extends B { get ["Symbol(Symbol.iterator)"]() { return 2; } }',
        code: 'class B { set [Symbol.iterator](x) {} } class A extends B { get ["Symbol(Symbol.iterator)"]() { return 2; } }',
      },
      {
        name: 'allows: class B { set v(x) {} [key]() {} } class A extends B { get v() { return 2; } }',
        code: 'class B { set v(x) {} [key]() {} } class A extends B { get v() { return 2; } }',
      },
      {
        name: 'allows: class B { @d set v(x) {} } class A extends B { get v() { return 2; } }',
        code: 'class B { @d set v(x) {} } class A extends B { get v() { return 2; } }',
      },
      {
        name: 'allows: class A extends mixin(B) { get v() { return 2; } }',
        code: 'class A extends mixin(B) { get v() { return 2; } }',
      },
      {
        name: 'allows: class A extends A { get v() { return 2; } }',
        code: 'class A extends A { get v() { return 2; } }',
      },
      {
        name: 'allows: const s = Symbol("s"); class B { set [s](x) {} } class A extends B { get [s]() { return 1; } }',
        code: 'const s = Symbol("s"); class B { set [s](x) {} } class A extends B { get [s]() { return 1; } }',
      },
      {
        name: 'allows: class B { abstract v: number; declare w: string; static {} [k: string]: any } class A extends B { get v() { re',
        code: 'class B { abstract v: number; declare w: string; static {} [k: string]: any } class A extends B { get v() { return 1; } static {} [k: string]: any }',
      },
    ],
    invalid: [
      {
        name: 'reports: class B { get v() { return 1; } set v(x) {} } class A extends B { get v() { return 2; } }',
        code: 'class B { get v() { return 1; } set v(x) {} } class A extends B { get v() { return 2; } }',
        errors: [{ messageId: 'incompleteOverride' }],
      },
      {
        name: 'reports: class B { get v() { return 1; } set v(x) {} } class A extends B { set v(x) {} }',
        code: 'class B { get v() { return 1; } set v(x) {} } class A extends B { set v(x) {} }',
        errors: [{ messageId: 'incompleteOverride' }],
      },
      {
        name: 'reports: class B { get v() { return 1; } set v(x) {} } const A = class extends B { get "v"() { return 2; } };',
        code: 'class B { get v() { return 1; } set v(x) {} } const A = class extends B { get "v"() { return 2; } };',
        errors: [{ messageId: 'incompleteOverride' }],
      },
      {
        name: 'reports: class A extends class { set v(x) {} } { get v() { return 1; } }',
        code: 'class A extends class { set v(x) {} } { get v() { return 1; } }',
        errors: [{ messageId: 'incompleteOverride' }],
      },
      {
        name: 'reports: const B = class { set v(x) {} }; const C = B; class A extends C { get v() { return 1; } }',
        code: 'const B = class { set v(x) {} }; const C = B; class A extends C { get v() { return 1; } }',
        errors: [{ messageId: 'incompleteOverride' }],
      },
      {
        name: 'reports: class B { set v(x) {} } class M extends B {} class A extends M { get v() { return 1; } }',
        code: 'class B { set v(x) {} } class M extends B {} class A extends M { get v() { return 1; } }',
        errors: [{ messageId: 'incompleteOverride' }],
      },
      {
        name: 'reports: class B { accessor v = 1; } class A extends B { get v() { return 1; } }',
        code: 'class B { accessor v = 1; } class A extends B { get v() { return 1; } }',
        errors: [{ messageId: 'incompleteOverride' }],
      },
      {
        name: 'reports: const k = "v"; class B { set v(x) {} } class A extends B { get [k]() { return 1; } }',
        code: 'const k = "v"; class B { set v(x) {} } class A extends B { get [k]() { return 1; } }',
        errors: [{ messageId: 'incompleteOverride' }],
      },
      {
        name: 'reports: class B { set null(x) {} } class A extends B { get [null]() { return 1; } }',
        code: 'class B { set null(x) {} } class A extends B { get [null]() { return 1; } }',
        errors: [{ messageId: 'incompleteOverride' }],
      },
      {
        name: 'reports: class B { static set constructor(x) {} } class A extends B { static get constructor() { return 1; } }',
        code: 'class B { static set constructor(x) {} } class A extends B { static get constructor() { return 1; } }',
        errors: [{ messageId: 'incompleteOverride' }],
      },
      {
        name: 'reports: class B { value() {} get value() { return 1; } } class A extends B { set value(x) {} }',
        code: 'class B { value() {} get value() { return 1; } } class A extends B { set value(x) {} }',
        errors: [{ messageId: 'incompleteOverride' }],
      },
    ],
  },
);
