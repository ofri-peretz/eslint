/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUselessFallbackInSpread } from '../../rules/maintainability/no-useless-fallback-in-spread';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-useless-fallback-in-spread', noUselessFallbackInSpread, {
  valid: [
    { name: 'spreading the value directly', code: 'x = { ...a };' },
    { name: '&& is not a fallback', code: 'x = { ...(a && {}) };' },
    {
      name: 'a non-empty fallback adds properties',
      code: 'x = { ...(a || { b: 1 }) };',
    },
    {
      name: 'a spread inside the fallback is not empty',
      code: 'x = { ...(a || { ...b }) };',
    },
    { name: 'an array fallback', code: 'x = { ...(a || []) };' },
    {
      name: 'array spread throws on undefined, so the fallback matters',
      code: 'x = [...(a || {})];',
    },
    {
      name: 'call spread throws on undefined, so the fallback matters',
      code: 'f(...(a || {}));',
    },
    {
      name: 'new spread keeps its fallback',
      code: 'new F(...(a ?? {}));',
    },
    {
      name: 'a fallback that is not spread',
      code: 'x = { key: a || {} };',
    },
    {
      name: 'a computed key is not a spread',
      code: "x = { ['k']: a ?? {} };",
    },
    {
      name: 'the fallback is wrapped by a type assertion before spreading',
      code: 'x = { ...((a || {}) as T) };',
    },
    {
      name: 'a wrapped empty object is not recognised',
      code: 'x = { ...(a || ({} as T)) };',
    },
    { name: 'a plain assignment', code: 'x = a || {};' },
    {
      name: 'a fallback with a user method call stays',
      code: "x = { ...(a['b']() || { c }) };",
    },
  ],
  invalid: [
    {
      name: '|| with an empty object',
      code: 'x = { ...(a || {}) };',
      errors: [
        { messageId: 'uselessFallback', line: 1, column: 16, endColumn: 18 },
      ],
    },
    {
      name: '?? with an empty object',
      code: 'x = { ...(a ?? {}) };',
      errors: [{ messageId: 'uselessFallback', column: 16 }],
    },
    {
      name: 'optional chaining on the left',
      code: 'x = { ...(a?.b || {}) };',
      errors: [{ messageId: 'uselessFallback' }],
    },
    {
      name: 'a call on the left is still evaluated once',
      code: 'x = { ...(f() ?? {}) };',
      errors: [{ messageId: 'uselessFallback' }],
    },
    {
      name: 'a string subscript call on the left',
      code: "x = { a, ...(b['c']() || {}) };",
      errors: [{ messageId: 'uselessFallback' }],
    },
    {
      name: 'a type assertion on the left',
      code: 'x = { ...((a as T) || {}) };',
      errors: [{ messageId: 'uselessFallback' }],
    },
    {
      name: 'a non-null assertion on the left',
      code: 'x = { ...(a! ?? {}) };',
      errors: [{ messageId: 'uselessFallback' }],
    },
    {
      name: 'a sequence expression on the left',
      code: 'x = { ...((a, b) || {}) };',
      errors: [{ messageId: 'uselessFallback' }],
    },
    {
      name: 'a comment inside the fallback',
      code: 'x = { ...(a || {} /* none */) };',
      errors: [{ messageId: 'uselessFallback' }],
    },
    {
      name: 'a nested chain of fallbacks',
      code: 'x = { ...(a || b || {}) };',
      errors: [{ messageId: 'uselessFallback' }],
    },
    {
      name: 'two spreads report twice',
      code: 'x = { ...(a || {}), ...(b ?? {}) };',
      errors: [
        { messageId: 'uselessFallback' },
        { messageId: 'uselessFallback' },
      ],
    },
  ],
});
