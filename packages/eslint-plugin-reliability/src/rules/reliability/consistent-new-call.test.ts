/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { consistentNewCall } from './consistent-new-call';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('consistent-new-call', consistentNewCall, {
  valid: [
    {
      name: 'always called with new',
      code: 'function F() {} new F(); new F();',
    },
    { name: 'always called without new', code: 'function f() {} f(); f();' },
    {
      name: 'a global the language allows either way',
      code: 'Date(); new Date(); Error(); new Error();',
    },
    {
      name: 'a call and a new of different functions',
      code: 'function a() {} function b() {} a(); new b();',
    },
    {
      name: 'a shadowing binding is a different function',
      code: 'function F() {} new F(); function g(F) { F(); }',
    },
    { name: 'a member callee is not tracked', code: 'o.f(); new o.f();' },
    { name: 'an unresolved name is not tracked', code: 'foo(); new foo();' },
    {
      name: 'two functions with the same name in separate scopes',
      code: 'function a() { function F() {} F(); } function b() { function F() {} new F(); }',
    },
  ],
  invalid: [
    {
      name: 'call then new',
      code: 'function F() {}\nF();\nnew F();',
      errors: [
        {
          messageId: 'inconsistentCall',
          line: 3,
          data: { used: 'with', other: 'without', line: 2 },
        },
      ],
    },
    {
      name: 'new then call',
      code: 'function F() {}\nnew F();\nF();',
      errors: [
        {
          messageId: 'inconsistentCall',
          line: 3,
          data: { used: 'without', other: 'with', line: 2 },
        },
      ],
    },
    {
      name: 'reported once per binding',
      code: 'function F() {} F(); new F(); F(); new F();',
      errors: [{ messageId: 'inconsistentCall' }],
    },
    {
      name: 'an imported binding',
      code: "import F from './f'; F(); new F();",
      errors: [{ messageId: 'inconsistentCall' }],
    },
    {
      name: 'a class used without new',
      code: 'class A {} new A(); A();',
      errors: [{ messageId: 'inconsistentCall' }],
    },
    {
      name: 'a variable holding a function',
      code: 'const f = () => 1; f(); new f();',
      errors: [{ messageId: 'inconsistentCall' }],
    },
    {
      name: 'the mixed use is inside a nested function',
      code: 'function F() {} F(); function g() { return new F(); }',
      errors: [{ messageId: 'inconsistentCall' }],
    },
  ],
});
