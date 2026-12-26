/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnnecessaryNestedTernary } from '../../rules/maintainability/no-unnecessary-nested-ternary';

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

const error = [{ messageId: 'mergeable' as const }];

ruleTester.run('no-unnecessary-nested-ternary', noUnnecessaryNestedTernary, {
  valid: [
    { name: 'a plain ternary', code: 'a ? x : y;' },
    {
      name: 'a nested ternary with three different values',
      code: 'a ? (b ? x : y) : z;',
    },
    {
      name: 'an else-if chain with different values',
      code: 'a ? x : b ? y : z;',
    },
    { name: 'a nested ternary in the condition', code: '(a ? b : c) ? x : y;' },
    {
      name: 'a nested ternary in the middle of a chain of different values',
      code: 'a ? (b ? x : y) : (c ? z : w);',
    },
    {
      name: 'the same value on both inner branches only',
      code: 'a ? (b ? x : x) : y;',
    },
    {
      name: 'a function call is a different branch from another call',
      code: 'a ? (b ? f() : g()) : h();',
    },
    {
      name: 'a type assertion makes the branches differ',
      code: 'a ? (b ? x : (y as T)) : y;',
    },
    {
      name: 'a non-null assertion makes the branches differ',
      code: 'a ? x : (b ? y : x!);',
    },
    {
      name: 'a satisfies wrapper makes the branches differ',
      code: 'a ? (b ? x : y satisfies T) : y;',
    },
    {
      name: 'a string that only looks the same',
      code: "a ? (b ? 'x' : 'y') : \"y\";",
    },
    {
      name: 'a branch repeated in the condition of the inner ternary',
      code: 'a ? (x ? p : q) : x;',
    },
    { name: 'a ternary that is an argument', code: 'f(a ? x : y);' },
    { name: 'a sequence expression branch', code: 'a ? (b ? x : (1, y)) : y;' },
  ],
  invalid: [
    {
      name: 'a member read against a computed read',
      code: "a ? (b ? x : o.k) : o['k'];",
      errors: error,
    },
    {
      name: 'the repeated branch is spelled with a subscript',
      code: "a ? (b ? x : o['k']) : o.k;",
      errors: error,
    },
    {
      name: 'the repeated branch is an optional subscript',
      code: "a ? (b ? x : o?.['k']) : o?.k;",
      errors: error,
    },
    {
      name: 'the alternate is repeated in the inner alternate',
      code: 'a ? (b ? x : y) : y;',
      errors: error,
    },
    {
      name: 'the alternate is repeated in the inner consequent',
      code: 'a ? (b ? y : x) : y;',
      errors: error,
    },
    {
      name: 'the consequent is repeated in the inner consequent',
      code: 'a ? x : (b ? x : y);',
      errors: error,
    },
    {
      name: 'the consequent is repeated in the inner alternate',
      code: 'a ? x : (b ? y : x);',
      errors: error,
    },
    {
      name: 'an else-if chain that repeats the first value',
      code: 'a ? x : b ? y : x;',
      errors: error,
    },
    {
      name: 'a repeated call expression',
      code: 'a ? (b ? f(1) : g()) : g();',
      errors: error,
    },
    {
      name: 'a repeated string literal',
      code: "a ? 'on' : b ? 'on' : 'off';",
      errors: error,
    },
    {
      name: 'a repeated member read with different spacing',
      code: 'a ? (b ? x : o.k) : o .k;',
      errors: error,
    },
    {
      name: 'a repeated branch with a comment inside',
      code: 'a ? (b ? x : y /* same */) : y;',
      errors: error,
    },
    {
      name: 'parenthesised repeated branches',
      code: 'a ? (b ? x : (y)) : ((y));',
      errors: error,
    },
    {
      name: 'a repeated typed branch',
      code: 'a ? (b ? x : (y as T)) : (y as T);',
      errors: error,
    },
    {
      name: 'a repeated optional-chaining read',
      code: 'a ? (b ? x : o?.k) : o?.k;',
      errors: error,
    },
    {
      name: 'a nested ternary that also contains its own merge',
      code: 'a ? (b ? (c ? p : q) : q) : q;',
      errors: [
        { messageId: 'mergeable' as const },
        { messageId: 'mergeable' as const },
      ],
    },
    {
      name: 'the report points at the outer ternary',
      code: 'const v = a ? (b ? x : y) : y;',
      errors: [
        { messageId: 'mergeable' as const, line: 1, column: 11, endColumn: 30 },
      ],
    },
  ],
});
