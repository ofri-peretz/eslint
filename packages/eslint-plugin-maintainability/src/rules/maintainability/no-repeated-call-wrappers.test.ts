/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noRepeatedCallWrappers } from '../../rules/maintainability/no-repeated-call-wrappers';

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

ruleTester.run('no-repeated-call-wrappers', noRepeatedCallWrappers, {
  valid: [
    {
      name: 'a single call',
      code: 'function f() { return 1; } String(f());',
    },
    {
      name: 'calls with different wrappers',
      code: 'function f() { return 1; } String(f()); Number(f());',
    },
    {
      name: 'one call is not wrapped',
      code: 'function f() { return 1; } String(f()); f();',
    },
    {
      name: 'a wrapper with two arguments',
      code: 'function f() { return 1; } String(f(), 1); String(f(), 1);',
    },
    {
      name: 'a call that is not the wrapper argument',
      code: 'function f() { return () => 1; } String(f()()); String(f()());',
    },
    {
      name: 'an optional call',
      code: 'function f() { return 1; } String(f?.()); String(f?.());',
    },
    {
      name: 'a wrapper that is not a conversion',
      code: 'function f() { return 1; } g(f()); g(f());',
    },
    {
      name: 'a wrapper with a member callee',
      code: 'function f() { return 1; } a.String(f()); a.String(f());',
    },
    {
      name: 'a wrapper callee that is an expression',
      code: 'function f() { return 1; } (x())(f()); (x())(f());',
    },
    {
      name: 'a new expression with a member callee',
      code: 'function f() { return 1; } new a.B(f()); new a.B(f());',
    },
    {
      name: 'a wrapper with an optional call',
      code: 'function f() { return 1; } String?.(f()); String?.(f());',
    },
    {
      name: 'a new expression with a different name',
      code: 'function f() { return 1; } new A(f()); new B(f());',
    },
    {
      name: 'a wrapper name is shadowed locally',
      code: 'function f() { return 1; } function g() { const String = (x) => x; String(f()); String(f()); }',
    },
    {
      name: 'a recursive call',
      code: 'function f(n) { return n ? String(f(n - 1)) : 1; } String(f(2));',
    },
    {
      name: 'an async function',
      code: 'async function f() { return 1; } String(f()); String(f());',
    },
    {
      name: 'a generator function',
      code: 'function* f() { yield 1; } String(f()); String(f());',
    },
    {
      name: 'an anonymous default export',
      code: 'export default function () { return 1; }',
    },
    {
      name: 'a function that is not called',
      code: 'function f() { return 1; } const g = f;',
    },
    {
      name: 'a new expression with two arguments',
      code: 'function f() { return 1; } new Box(f(), 1); new Box(f(), 1);',
    },
    {
      name: 'a wrapper shadowed at only one call site',
      code: 'function f() { return 1; } String(f()); function g() { const String = (x) => x; String(f()); }',
    },
  ],
  invalid: [
    {
      name: 'every call wrapped in String',
      code: 'function f() { return 1; } String(f()); String(f());',
      errors: [
        { messageId: 'repeatedCallWrapper', data: { wrapper: 'String()' } },
      ],
    },
    {
      name: 'a function passed as an argument is not a call',
      code: 'function f() { return 1; } String(f()); String(f()); g(f);',
      errors: [{ messageId: 'repeatedCallWrapper' }],
    },
    {
      name: 'a construction of the function is not a call',
      code: 'function f() { return 1; } String(f()); String(f()); new f();',
      errors: [{ messageId: 'repeatedCallWrapper' }],
    },
    {
      name: 'calls before the declaration',
      code: 'String(f()); String(f()); function f() { return 1; }',
      errors: [{ messageId: 'repeatedCallWrapper' }],
    },
    {
      name: 'every call wrapped in new',
      code: 'function f() { return 1; } new Box(f()); new Box(f());',
      errors: [
        { messageId: 'repeatedCallWrapper', data: { wrapper: 'new Box()' } },
      ],
    },
    {
      name: 'every call wrapped in BigInt among other references',
      code: 'function f() { return 1; } BigInt(f()); BigInt(f()); const g = f;',
      errors: [{ messageId: 'repeatedCallWrapper' }],
    },
    {
      name: 'every call wrapped in Boolean',
      code: 'function f() { return 1; } Boolean(f()); Boolean(f()); Boolean(f());',
      errors: [{ messageId: 'repeatedCallWrapper' }],
    },
    {
      name: 'every call wrapped in Number, inside a nested scope',
      code: 'function f() { return 1; } function g() { return Number(f()); } Number(f()); Number(f());',
      errors: [{ messageId: 'repeatedCallWrapper' }],
    },
  ],
});
