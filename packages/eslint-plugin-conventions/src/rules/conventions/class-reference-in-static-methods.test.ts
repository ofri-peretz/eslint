import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { classReferenceInStaticMethods } from './class-reference-in-static-methods';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

const errors = [{ messageId: 'violation' as const }];
const inStatic = (body: string) =>
  `class A extends B { static m() { ${body} } }`;

ruleTester.run(
  'class-reference-in-static-methods',
  classReferenceInStaticMethods,
  {
    valid: [
      {
        name: 'accepts: this and super',
        code: inStatic('this.x(); super.y();'),
      },
      {
        name: 'accepts: construction and bare reference',
        code: inStatic('new A(); use(A, B);'),
      },
      {
        name: 'accepts: writes',
        code: inStatic('A.n = 1; A.n++; delete A.n; B.n = 2;'),
      },
      {
        name: 'accepts: private member',
        code: 'class A { static #n; static m() { return A.#n; } }',
      },
      { name: 'accepts: optional access', code: inStatic('A?.x;') },
      {
        name: 'accepts: instance method',
        code: 'class A { m() { return A.x; } }',
      },
      {
        name: 'accepts: static field and block',
        code: 'class A { static y = A.x; static { A.x; } }',
      },
      {
        name: 'accepts: computed method key',
        code: 'class A { static [A.x]() {} }',
      },
      {
        name: 'accepts: nested functions',
        code: inStatic('function f() { A.x; } g(function () { A.x; });'),
      },
      {
        name: 'accepts: field of a nested class',
        code: inStatic('class C { y = A.x; }'),
      },
      { name: 'accepts: outside any class', code: 'A.x;' },
      {
        name: 'accepts: shadowed class name',
        code: inStatic('const A = other; A.x;'),
      },
      {
        name: 'accepts: shadowed superclass name',
        code: inStatic('const B = other; B.x;'),
      },
      { name: 'accepts: unrelated object', code: inStatic('C.x; a.b.c;') },
      {
        name: 'accepts: class name preferred',
        code: 'class A { static m() { return A.x; } }',
        options: [{ preferThis: false }],
      },
      {
        name: 'accepts: superclass name preferred',
        code: inStatic('B.x;'),
        options: [{ preferSuper: false }],
      },
    ],
    invalid: [
      { name: 'reports: class name', code: inStatic('return A.x;'), errors },
      {
        name: 'reports: computed member',
        code: inStatic("return A['x'];"),
        errors,
      },
      {
        name: 'reports: inside an arrow',
        code: inStatic('return () => A.x;'),
        errors,
      },
      {
        name: 'reports: assignment source',
        code: inStatic('y = A.x;'),
        errors,
      },
      {
        name: 'reports: other unary operator',
        code: inStatic('!A.x;'),
        errors,
      },
      {
        name: 'reports: anonymous class bound to a const',
        code: 'const A = class { static m() { return A.x; } };',
        errors,
      },
      {
        name: 'reports: superclass name',
        code: inStatic('return B.x();'),
        errors,
      },
      {
        name: 'reports: this when the name is preferred',
        code: inStatic('return this.x;'),
        options: [{ preferThis: false }],
        errors,
      },
      {
        name: 'reports: this in an anonymous class',
        code: 'use(class { static m() { return this.x; } });',
        options: [{ preferThis: false }],
        errors,
      },
      {
        name: 'reports: super when the name is preferred',
        code: inStatic('return super.x;'),
        options: [{ preferSuper: false }],
        errors,
      },
      {
        name: 'reports: super of an expression superclass',
        code: 'class A extends mix(B) { static m() { return super.x; } }',
        options: [{ preferSuper: false }],
        errors,
      },
    ],
  },
);
