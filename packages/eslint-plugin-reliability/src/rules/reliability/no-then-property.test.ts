/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noThenProperty } from './no-then-property';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-then-property', noThenProperty, {
  valid: [
    {
      name: 'a Joi when with not',
      code: 'Joi.when(ref, { not: false, then: a });',
    },
    {
      name: 'a Joi or yup when condition',
      code: 'Joi.when(ref, { is: true, then: a, otherwise: b });',
    },
    {
      name: 'a JSON Schema if/then/else',
      code: 'const s = { if: c, then: a, else: b };',
    },
    {
      name: 'a spread beside then',
      code: 'const o = { ...x, then: a, is: 1 };',
    },
    { name: 'another class member', code: 'class A { next() {} }' },
    { name: 'an export of another name', code: 'const x = 1; export { x };' },
    { name: 'a bare re-export', code: "export * from './other';" },
    {
      name: 'a namespace re-export of another name',
      code: "export * as ns from './other';",
    },
    { name: 'calling then is fine', code: 'p.then(f);' },
    { name: 'another key', code: 'const o = { next() {} };' },
    { name: 'a then variable', code: 'const then = 1;' },
    { name: 'a computed non-static key', code: 'const o = { [k]: 1 };' },
    {
      name: 'assigning another property',
      code: "Object.defineProperty(o, 'next', {});",
    },
    {
      name: 'defineProperty on another object',
      code: "Foo.defineProperty(o, 'then', {});",
    },
    { name: 'destructuring then is reading', code: 'const { then } = p;' },
    { name: 'an exported other name', code: 'export const andThen = 1;' },
  ],
  invalid: [
    {
      name: 'a computed key beside then',
      code: 'const o = { [k]: 1, then() {} };',
      errors: [{ messageId: 'thenProperty', data: { kind: 'object' } }],
    },
    {
      name: 'a spread does not make it a condition',
      code: 'const o = { ...x, then() {} };',
      errors: [{ messageId: 'thenProperty', data: { kind: 'object' } }],
    },
    {
      name: 'a namespace re-export named then',
      code: "export * as then from './other';",
      errors: [{ messageId: 'thenProperty', data: { kind: 'module' } }],
    },
    {
      name: 'a string-named namespace re-export',
      code: "export * as 'then' from './other';",
      errors: [{ messageId: 'thenProperty', data: { kind: 'module' } }],
    },
    {
      name: 'a string-named export',
      code: 'const x = 1; export { x as "then" };',
      errors: [{ messageId: 'thenProperty', data: { kind: 'module' } }],
    },
    {
      name: 'an object method',
      code: 'const config = { then(resolve) { resolve(1); } };',
      errors: [{ messageId: 'thenProperty', data: { kind: 'object' } }],
    },
    {
      name: 'a quoted key',
      code: "const o = { 'then': 1 };",
      errors: [{ messageId: 'thenProperty' }],
    },
    {
      name: 'a computed string key',
      code: "const o = { ['then']: f };",
      errors: [{ messageId: 'thenProperty' }],
    },
    {
      name: 'a class method',
      code: 'class Query { then(onDone) { return run(this).then(onDone); } }',
      errors: [{ messageId: 'thenProperty', data: { kind: 'class' } }],
    },
    {
      name: 'a class field',
      code: 'class C { then = () => {}; }',
      errors: [{ messageId: 'thenProperty', data: { kind: 'class' } }],
    },
    {
      name: 'an exported function',
      code: 'export function then() {}',
      errors: [{ messageId: 'thenProperty', data: { kind: 'module' } }],
    },
    {
      name: 'an exported const',
      code: 'export const then = 1;',
      errors: [{ messageId: 'thenProperty', data: { kind: 'module' } }],
    },
    {
      name: 'an export specifier',
      code: 'const run = 1; export { run as then };',
      errors: [{ messageId: 'thenProperty', data: { kind: 'module' } }],
    },
    {
      name: 'Object.defineProperty',
      code: "Object.defineProperty(o, 'then', { value: f });",
      errors: [{ messageId: 'thenProperty', data: { kind: 'object' } }],
    },
    {
      name: 'Reflect.defineProperty with a computed member',
      code: "Reflect['defineProperty'](o, 'then', { value: f });",
      errors: [{ messageId: 'thenProperty' }],
    },
  ],
});
