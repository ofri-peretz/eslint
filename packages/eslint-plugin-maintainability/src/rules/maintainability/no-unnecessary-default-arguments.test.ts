/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnnecessaryDefaultArguments } from '../../rules/maintainability/no-unnecessary-default-arguments';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run(
  'no-unnecessary-default-arguments',
  noUnnecessaryDefaultArguments,
  {
    valid: [
      {
        name: 'a parameter named like the callee is not the function declaration',
        code: 'function g(f = 1) { f(1); }',
      },
      { name: 'a member callee is not checked', code: 'obj.f(1);' },
      { name: 'omitting the default', code: 'function f(a = 1) {} f();' },
      { name: 'a different literal', code: 'function f(a = 1) {} f(2);' },
      { name: 'a non-literal argument', code: 'function f(a = 1) {} f(x);' },
      { name: 'a non-literal default', code: 'function f(a = x) {} f(1);' },
      { name: 'a parameter without default', code: 'function f(a) {} f(1);' },
      {
        name: 'the last argument differs',
        code: "function f(a = 1, b = 'x') {} f(1, 'y');",
      },
      {
        name: 'an extra argument beyond the parameters',
        code: 'function f(a = 1) {} f(1, 2);',
      },
      {
        name: 'a spread argument hides the positions',
        code: 'function f(a = 1) {} f(...xs);',
      },
      { name: 'an undeclared callee', code: 'g(1);' },
      {
        name: 'a method or arrow is not a declaration (known false negative)',
        code: 'const g = (a = 1) => a; g(1);',
      },
      {
        name: 'a function reassigned later',
        code: 'function f(a = 1) {} f = () => {}; f(1);',
      },
      { name: 'a name declared as a variable', code: 'var f = 1; f(1);' },
      {
        name: 'a function declared twice in script',
        code: 'function f(a = 1) {} function f(a = 2) {} f(1);',
        languageOptions: { sourceType: 'script' },
      },
      {
        name: 'a member callee when a function is named undefined',
        code: 'function undefined(a = 1) {} obj.f(1);',
        languageOptions: { sourceType: 'script' },
      },
      {
        name: 'a spread before a trailing default',
        code: 'function f(a = 1, b = 2) {} f(...xs, 2);',
      },
      {
        name: 'a class is not a function declaration',
        code: 'class f {} f(1);',
      },
      {
        name: 'an import is not a function declaration',
        code: "import f from 'x'; f(1);",
      },
      {
        name: 'a destructured default is not checked',
        code: 'function f({ a } = {}) {} f({});',
      },
    ],
    invalid: [
      {
        name: 'the only argument repeats its default',
        code: 'function f(a = 1) {} f(1);',
        errors: [{ messageId: 'unnecessaryArgument' }],
      },
      {
        name: 'the trailing argument repeats its default',
        code: "function f(a = 1, b = 'x') {} f(2, 'x');",
        errors: [{ messageId: 'unnecessaryArgument' }],
      },
      {
        name: 'a run of trailing defaults reports the first of them',
        code: "function f(a = 1, b = 'x', c = null) {} f(1, 'x', null);",
        errors: [{ messageId: 'unnecessaryArgument' }],
      },
      {
        name: 'boolean default',
        code: 'function f(a = false) {} f(false);',
        errors: [{ messageId: 'unnecessaryArgument' }],
      },
      {
        name: 'null default',
        code: 'function f(a = null) {} f(null);',
        errors: [{ messageId: 'unnecessaryArgument' }],
      },
      {
        name: 'declared later in the file',
        code: 'f(1); function f(a = 1) {}',
        errors: [{ messageId: 'unnecessaryArgument' }],
      },
      {
        name: 'call inside a nested scope finds the outer declaration',
        code: 'function f(a = 1) {} function g() { f(1); }',
        errors: [{ messageId: 'unnecessaryArgument' }],
      },
    ],
  },
);
