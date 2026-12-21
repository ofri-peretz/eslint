/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noMisleadingUnbracedBody } from '../../rules/maintainability/no-misleading-unbraced-body';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-misleading-unbraced-body', noMisleadingUnbracedBody, {
  valid: [
    {
      name: 'a braced body',
      code: 'if (a) {\n  one();\n  two();\n}',
    },
    {
      // browserify test/multi_bundle/_prelude.js:1 — minifier output has no
      // spaces between statements, so no layout is being misread.
      name: 'minified statements packed with no whitespace between them',
      code: 'function s(o){if(!t[o]){if(i)return i(o,!0);throw new Error("x")}return n}',
    },
    {
      name: 'the next statement lines up with the if',
      code: 'if (a)\n  one();\ntwo();',
    },
    {
      name: 'an if with no indentation at all',
      code: 'if (a)\none();\ntwo();',
    },
    {
      name: 'a body dedented below the if',
      code: 'function f() {\n    if (a)\n  one();\n  two();\n}',
    },
    {
      name: 'a next statement dedented below the if',
      code: 'function f() {\n    if (a) one();\n  two();\n}',
    },
    {
      name: 'an if with an else is not checked',
      code: 'if (a)\n  one();\nelse\n  two();\n  three();',
    },
    {
      name: 'the unbraced body is the last statement',
      code: 'if (a)\n  one();',
    },
    {
      name: 'a next statement indented unlike the body',
      code: 'if (a)\n    one();\n  two();',
    },
  ],
  invalid: [
    {
      name: 'a second statement indented like the if body',
      code: 'if (a)\n  one();\n  two();',
      errors: [{ messageId: 'misleadingBody', line: 3 }],
    },
    {
      name: 'a body on the if line followed by an indented statement',
      code: 'if (a) one();\n  two();',
      errors: [{ messageId: 'misleadingBody', line: 2 }],
    },
    {
      name: 'everything on one line',
      code: 'if (a) one(); two();',
      errors: [{ messageId: 'misleadingBody' }],
    },
    {
      name: 'a for loop',
      code: 'for (let i = 0; i < 3; i++)\n  one();\n  two();',
      errors: [{ messageId: 'misleadingBody', line: 3 }],
    },
    {
      name: 'a for-in loop',
      code: 'for (const k in o)\n  one();\n  two();',
      errors: [{ messageId: 'misleadingBody', line: 3 }],
    },
    {
      name: 'a for-of loop',
      code: 'for (const x of xs)\n  one();\n  two();',
      errors: [{ messageId: 'misleadingBody', line: 3 }],
    },
    {
      name: 'a while loop',
      code: 'while (a)\n  one();\n  two();',
      errors: [{ messageId: 'misleadingBody', line: 3 }],
    },
    {
      name: 'inside a function',
      code: 'function f() {\n  if (a)\n    one();\n    two();\n}',
      errors: [{ messageId: 'misleadingBody', line: 4 }],
    },
    {
      name: 'a blank line between does not hide it',
      code: 'if (a)\n  one();\n\n  two();',
      errors: [{ messageId: 'misleadingBody', line: 4 }],
    },
    {
      name: 'a switch case',
      code: 'switch (k) {\n  case 1:\n    if (a)\n      one();\n      two();\n}',
      errors: [{ messageId: 'misleadingBody', line: 5 }],
    },
    {
      name: 'inside a class static block',
      code: 'class A {\n  static {\n    if (a)\n      one();\n      two();\n  }\n}',
      errors: [{ messageId: 'misleadingBody', line: 5 }],
    },
    {
      name: 'inside a namespace',
      code: 'namespace N {\n  if (a)\n    one();\n    two();\n}',
      errors: [{ messageId: 'misleadingBody', line: 4 }],
    },
  ],
});
