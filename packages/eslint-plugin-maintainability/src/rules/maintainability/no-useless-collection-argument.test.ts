/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUselessCollectionArgument } from '../../rules/maintainability/no-useless-collection-argument';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-useless-collection-argument', noUselessCollectionArgument, {
  valid: [
    { name: 'no argument', code: 'new Set();' },
    { name: 'a non-empty array', code: 'new Set([1]);' },
    {
      name: 'an array with a hole adds undefined',
      code: 'new Set([,]);',
    },
    { name: 'an identifier', code: 'new Set(items);' },
    { name: 'a non-empty string', code: "new Set('a');" },
    { name: 'a number literal', code: 'new Set(0);' },
    { name: 'a template with an expression', code: 'new Set(`${a}`);' },
    { name: 'a regular expression literal', code: 'new Set(/a/);' },
    { name: 'a not-collection constructor', code: 'new Array([]);' },
    { name: 'a member constructor', code: 'new ns.Set([]);' },
    { name: 'a call is not a new expression', code: 'Set([]);' },
    { name: 'two arguments', code: 'new Map([], extra);' },
    { name: 'a spread argument', code: 'new Set(...[]);' },
    {
      name: '|| fallback is not nullish-only',
      code: 'new Set(x || []);',
    },
    { name: '?? with a real fallback', code: 'new Set(x ?? defaults);' },
    { name: '?? with a non-empty array', code: 'new Set(x ?? [1]);' },
    {
      name: 'a shadowed Set',
      code: 'class Set { constructor(a) {} } new Set([]);',
    },
    {
      name: 'a shadowed undefined',
      code: 'const undefined = 1; new Set(undefined);',
    },
    {
      name: 'a shadowed collection in a function parameter',
      code: 'function f(Map) { return new Map(null); }',
    },
    {
      name: 'a nullish fallback is kept for WeakSet, whose typing only takes arrays',
      code: 'new WeakSet(x ?? []);',
    },
    {
      name: 'a user property named like an empty value',
      code: 'new Set(a.undefined);',
    },
    {
      name: 'a string subscript call result',
      code: "new Set(a['b']());",
    },
    {
      name: 'a computed object key does not matter',
      code: "new Set({ ['k']: [] });",
    },
    {
      name: 'optional chaining result',
      code: 'new Set(a?.b);',
    },
  ],
  invalid: [
    {
      name: 'empty array',
      code: 'new Set([]);',
      errors: [
        { messageId: 'uselessArgument', line: 1, column: 9, endColumn: 11 },
      ],
    },
    {
      name: 'null',
      code: 'new Map(null);',
      errors: [{ messageId: 'uselessArgument', column: 9, endColumn: 13 }],
    },
    {
      name: 'undefined',
      code: 'new Set(undefined);',
      errors: [{ messageId: 'uselessArgument' }],
    },
    {
      name: 'empty string',
      code: "new Set('');",
      errors: [{ messageId: 'uselessArgument' }],
    },
    {
      name: 'empty template literal',
      code: 'new Set(``);',
      errors: [{ messageId: 'uselessArgument' }],
    },
    {
      name: 'WeakMap with an empty array',
      code: 'new WeakMap([]);',
      errors: [{ messageId: 'uselessArgument' }],
    },
    {
      name: 'WeakSet with null',
      code: 'new WeakSet(null);',
      errors: [{ messageId: 'uselessArgument' }],
    },
    {
      name: 'nullish fallback to an empty array',
      code: 'new Set(x ?? []);',
      errors: [{ messageId: 'uselessArgument', column: 14 }],
    },
    {
      name: 'nullish fallback to null',
      code: 'new Map(x ?? null);',
      errors: [{ messageId: 'uselessArgument' }],
    },
    {
      name: 'a call as the value, still evaluated once',
      code: 'new Map(f() ?? []);',
      errors: [{ messageId: 'uselessArgument' }],
    },
    {
      name: 'a string subscript call as the value',
      code: "new Set(a['b']() ?? '');",
      errors: [{ messageId: 'uselessArgument' }],
    },
    {
      name: 'optional chaining as the value',
      code: 'new Set(a?.b ?? undefined);',
      errors: [{ messageId: 'uselessArgument' }],
    },
    {
      name: 'a type assertion around the empty array',
      code: 'new Set([] as string[]);',
      errors: [{ messageId: 'uselessArgument' }],
    },
    {
      name: 'a non-null assertion around null',
      code: 'new Set(null!);',
      errors: [{ messageId: 'uselessArgument' }],
    },
    {
      name: 'a type assertion around a fallback',
      code: 'new Set((x ?? []) as Iterable<string>);',
      errors: [{ messageId: 'uselessArgument' }],
    },
    {
      name: 'a comment inside the argument',
      code: 'new Set(/* none */ []);',
      errors: [{ messageId: 'uselessArgument' }],
    },
    {
      name: 'a sequence expression is not unwrapped, the nullish fallback still is',
      code: 'new Set((a, b) ?? []);',
      errors: [{ messageId: 'uselessArgument' }],
    },
  ],
});
