/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { maxLinesPerFunction } from './max-lines-per-function';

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

const two = [{ maximum: 2 }] as const;
const long = (count: number, maximum = 2) => [
  { messageId: 'maxLinesPerFunction' as const, data: { count, maximum } },
];

ruleTester.run('max-lines-per-function', maxLinesPerFunction, {
  valid: [
    {
      name: 'does not count lines outside the function',
      code: 'x();\ny();\nfunction f() {\n  a();\n}\nz();',
      options: [{ maximum: 3 }],
    },
    {
      name: 'allows a two-line function at the limit',
      code: 'function f() {\n}',
      options: [...two],
    },
    {
      name: 'allows blank and comment lines inside a function because they are not counted',
      code: 'function f() {\n\n// c\n}',
      options: [...two],
    },
    {
      name: 'allows an immediately invoked function expression over the limit',
      code: '(function () {\n  a();\n})();',
      options: [...two],
    },
    {
      name: 'allows a JSX component declaration over the limit',
      code: 'function Foo() {\n  return <a/>;\n}',
      filename: 'a.tsx',
      options: [...two],
    },
    {
      name: 'allows an arrow JSX component over the limit',
      code: 'const Foo = () => (\n  <a>\n  </a>\n);',
      filename: 'a.tsx',
      options: [...two],
    },
    {
      name: 'allows a function expression component returning a fragment',
      code: 'const x = function Foo() {\n  return <></>;\n};',
      filename: 'a.tsx',
      options: [...two],
    },
    {
      name: 'allows a short function when the options object sets no maximum',
      code: 'function f() {\n}',
      options: [{}],
    },
  ],
  invalid: [
    {
      name: 'reports a function declaration over the limit',
      code: 'function f() {\n  a();\n}',
      options: [...two],
      errors: long(3),
    },
    {
      name: 'reports a function expression over the limit',
      code: 'const f = function () {\n  a();\n};',
      options: [...two],
      errors: long(3),
    },
    {
      name: 'reports an arrow callback over the limit',
      code: 'g(() => {\n  a();\n});',
      options: [...two],
      errors: long(3),
    },
    {
      name: 'reports a lowercase function returning JSX because it is not a component',
      code: 'function foo() {\n  return <a/>;\n}',
      filename: 'a.tsx',
      options: [...two],
      errors: long(3),
    },
    {
      name: 'reports a capitalised function that returns no JSX',
      code: 'function Foo() {\n  return 1;\n}',
      options: [...two],
      errors: long(3),
    },
    {
      name: 'reports an immediately invoked arrow function over the limit',
      code: '(() => {\n  a();\n})();',
      options: [...two],
      errors: long(3),
    },
    {
      name: 'reports a 201-line function under the default maximum of 200',
      code: `function f() {\n${'a();\n'.repeat(199)}}`,
      errors: long(201, 200),
    },
  ],
});
