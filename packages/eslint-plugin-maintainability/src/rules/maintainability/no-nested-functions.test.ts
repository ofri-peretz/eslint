/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noNestedFunctions } from '../../rules/maintainability/no-nested-functions';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

ruleTester.run('no-nested-functions', noNestedFunctions, {
  valid: [
    {
      name: 'five levels',
      code: 'function a() { function b() { function c() { function d() { function e() {} } } } }',
    },
    {
      name: 'depth two with threshold two',
      code: 'function a() { function b() {} }',
      options: [{ threshold: 2 }],
    },
    {
      name: 'test callbacks do not count',
      code: 'describe("x", () => { it("y", () => { function a() { function b() { function c() {} } } }); });',
      options: [{ threshold: 3 }],
    },
    {
      name: 'test modifiers do not count',
      code: 'describe.only("x", () => { it.skip("y", () => { function a() {} }); });',
      options: [{ threshold: 1 }],
    },
  ],
  invalid: [
    {
      name: 'six levels',
      code: 'function a() { function b() { function c() { function d() { function e() { function f() {} } } } } }',
      errors: [{ messageId: 'tooDeep' }],
    },
    {
      name: 'depth three with threshold two',
      code: 'function a() { function b() { function c() {} } }',
      options: [{ threshold: 2 }],
      errors: [{ messageId: 'tooDeep' }],
    },
    {
      name: 'arrows and callbacks count',
      code: 'a(() => b(() => c(function () {})));',
      options: [{ threshold: 2 }],
      errors: [{ messageId: 'tooDeep' }],
    },
    {
      name: 'non-test call callbacks count',
      code: 'foo(() => { bar(() => {}); });',
      options: [{ threshold: 1 }],
      errors: [{ messageId: 'tooDeep' }],
    },
    {
      name: 'member call that is not a test hook counts',
      code: 'a.b(() => { c(() => {}); });',
      options: [{ threshold: 1 }],
      errors: [{ messageId: 'tooDeep' }],
    },
  ],
});
