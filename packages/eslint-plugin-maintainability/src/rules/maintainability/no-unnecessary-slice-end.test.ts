/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnnecessarySliceEnd } from '../../rules/maintainability/no-unnecessary-slice-end';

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

const error = [{ messageId: 'unnecessarySliceEnd' as const }];
const P = 'const a = [1, 2];\n';

/** Receivers the rule can prove are a builtin array or string. */
const PROVEN: Array<[string, string]> = [
  ['an array literal', '[1, 2]'],
  ['an array literal with a hole', '[, 1]'],
  ['a string literal', "'abc'"],
  ['a template literal', '`a b`'],
  ['Array.from', 'Array.from(x)'],
  ['Object.keys', 'Object.keys(o)'],
  ['a split result', "'a b'.split(' ')"],
  ['an array chain', '[1].map(f)'],
  ['a string chain', "'a'.trim()"],
  ['a String() call', 'String(x)'],
  ['a type assertion', '([] as number[])'],
  ['a non-null assertion', '[1]!'],
];

/** Receivers the rule cannot prove: they may be anything with a slice method. */
const UNPROVEN: Array<[string, string]> = [
  ['an unresolved identifier', 'x'],
  ['a member of this', 'this.items'],
  ['a constructed object', 'new Foo()'],
  ['a call of an unknown function', 'foo(x)'],
  ['a call of an unknown method', 'a.b(x)'],
  ['a Number() call', 'Number(x)'],
  ['an immediately invoked function', '(() => [])()'],
  ['a dynamic subscript call', 'a[k](x)'],
  ['a method that is not in the table', 'Object.assign(o)'],
  ['an array method that is not in the table', '[1].find(f)'],
  ['a number literal', '(1)'],
  ['a regular expression literal', '/x/'],
  ['a sequence expression', '(0, [1])'],
  ['an optional call callee', '[1]?.map(f)'],
  ['an optional call', '[1].map?.(f)'],
  ['an object literal', '({})'],
];

ruleTester.run('no-unnecessary-slice-end', noUnnecessarySliceEnd, {
  valid: [
    ...UNPROVEN.map(([name, receiver]) => ({
      name: `${name} is not proven to be a builtin`,
      code: `${receiver}.slice(1, Infinity);`,
    })),
    {
      name: 'a var declared twice',
      code: 'var a = [1]; var a = [2]; a.slice(1, Infinity);',
    },
    {
      name: 'a let binding can change',
      code: 'let a = [1]; a.slice(1, Infinity);',
    },
    {
      name: 'an unannotated parameter',
      code: 'function f(a) { return a.slice(1, a.length); }',
    },
    {
      name: 'an unknown annotation',
      code: 'function f(a: Foo) { return a.slice(1, a.length); }',
    },
    {
      name: 'a number annotation',
      code: 'function f(a: number) { return a.slice(1, a.length); }',
    },
    {
      name: 'an any-annotated const',
      code: 'const a: any = [1]; a.slice(1, Infinity);',
    },
    {
      name: 'a destructured binding',
      code: 'const { a } = o; a.slice(1, Infinity);',
    },
    {
      name: 'a for-of binding',
      code: 'for (const a of xs) a.slice(1, Infinity);',
    },
    {
      name: 'an import binding',
      code: "import a from 'x'; a.slice(1, Infinity);",
    },
    {
      name: 'a self-referencing const stops resolving',
      code: 'const a = a.slice(0); a.slice(1, Infinity);',
    },
    {
      name: 'a shadowed Array.from',
      code: 'const Array = { from: f }; Array.from(x).slice(1, Infinity);',
    },
    {
      name: 'a shadowed String()',
      code: 'function String() {} String(x).slice(1, Infinity);',
    },
    { name: 'an end of 2', code: `${P}a.slice(1, 2);` },
    { name: 'the length of another array', code: `${P}a.slice(1, b.length);` },
    {
      name: 'another property of the same array',
      code: `${P}a.slice(1, a.size);`,
    },
    {
      name: 'a start that may reassign the receiver',
      code: `${P}a.slice(f(), a.length);`,
    },
    {
      name: 'the length of a nested member',
      code: `${P}a.slice(1, a.b.length);`,
    },
    {
      name: 'an array literal is not compared by text',
      code: '[1, 2].slice(1, [1, 2].length);',
    },
    { name: 'Number.MAX_VALUE', code: `${P}a.slice(1, Number.MAX_VALUE);` },
    {
      name: 'POSITIVE_INFINITY on another object',
      code: `${P}a.slice(1, Foo.POSITIVE_INFINITY);`,
    },
    {
      name: 'a shadowed Number',
      code: `${P}const Number = { POSITIVE_INFINITY: 1 }; a.slice(1, Number.POSITIVE_INFINITY);`,
    },
    {
      name: 'a shadowed Infinity',
      code: `${P}const Infinity = 1; a.slice(1, Infinity);`,
    },
    { name: 'an end that is an identifier', code: `${P}a.slice(1, n);` },
    { name: 'slice with one argument', code: `${P}a.slice(1);` },
    {
      name: 'slice with three arguments',
      code: `${P}a.slice(1, Infinity, 3);`,
    },
    { name: 'a spread start', code: `${P}a.slice(...r, Infinity);` },
    { name: 'a spread end', code: `${P}a.slice(1, ...r);` },
    { name: 'an optional call', code: `${P}a.slice?.(1, Infinity);` },
    { name: 'an optional member', code: `${P}a?.slice(1, Infinity);` },
    { name: 'an optional length', code: `${P}a.slice(1, a?.length);` },
    { name: 'a dynamic subscript', code: `${P}a[m](1, Infinity);` },
    { name: 'a bare function call', code: 'slice(1, Infinity);' },
    {
      name: 'another method with the same arguments',
      code: `${P}a.splice(1, Infinity);`,
    },
    {
      name: 'a user-defined slice on a class instance',
      code: 'class Box { slice(a: number, b: number) { return a + b; } }\nconst box = new Box();\nbox.slice(1, Infinity);',
    },
    {
      name: 'a computed key is not a method call',
      code: "const o = { ['slice']: 1 }; o.slice;",
    },
    {
      name: 'a sequence receiver is not looked through',
      code: `${P}(0, a).slice(1, Infinity);`,
    },
  ],
  invalid: [
    ...PROVEN.map(([name, receiver]) => ({
      name: `Infinity on ${name}`,
      code: `${receiver}.slice(1, Infinity);`,
      errors: error,
    })),
    {
      name: 'Infinity names itself in the message data',
      code: `${P}a.slice(1, Infinity);`,
      errors: [
        {
          messageId: 'unnecessarySliceEnd' as const,
          data: { description: 'Infinity' },
        },
      ],
    },
    {
      name: 'the length of the same array names itself in the message data',
      code: `${P}a.slice(1, a.length);`,
      errors: [
        {
          messageId: 'unnecessarySliceEnd' as const,
          data: { description: 'a.length' },
        },
      ],
    },
    {
      name: 'Number.POSITIVE_INFINITY',
      code: `${P}a.slice(1, Number.POSITIVE_INFINITY);`,
      errors: error,
    },
    {
      name: 'string subscripts spell the same call',
      code: `${P}a['slice'](1, a['length']);`,
      errors: error,
    },
    {
      name: 'a string subscript on POSITIVE_INFINITY',
      code: `${P}a['slice'](1, Number['POSITIVE_INFINITY']);`,
      errors: error,
    },
    {
      name: 'a template-literal subscript',
      code: `${P}a[\`slice\`](1, Infinity);`,
      errors: error,
    },
    {
      name: 'an identifier start',
      code: `${P}const i = 1; a.slice(i, a.length);`,
      errors: error,
    },
    {
      name: 'a comment inside the call',
      code: `${P}a.slice(1, /* all of it */ Infinity);`,
      errors: error,
    },
    {
      name: 'a parenthesised receiver',
      code: `${P}(a).slice(1, Infinity);`,
      errors: error,
    },
    {
      name: 'type assertions around the receiver and the length',
      code: 'function f(a: string[]) { return (a as string[]).slice(1, a!.length); }',
      errors: error,
    },
    {
      name: 'a satisfies wrapper around Number',
      code: `${P}a.slice(1, (Number satisfies object).POSITIVE_INFINITY);`,
      errors: error,
    },
    {
      name: 'an array-annotated parameter',
      code: 'function f(a: string[]) { return a.slice(1, a.length); }',
      errors: error,
    },
    {
      name: 'a string-annotated parameter',
      code: 'function f(s: string) { return s.slice(1, s.length); }',
      errors: error,
    },
    {
      name: 'a const string',
      code: "const s = 'abc'; s.slice(1, s.length);",
      errors: error,
    },
    {
      name: 'a const alias of a const array',
      code: `${P}const b = a; b.slice(1, b.length);`,
      errors: error,
    },
    {
      name: 'a const that holds a chain result',
      code: `${P}const b = a.map(f); b.slice(1, Infinity);`,
      errors: error,
    },
    {
      name: 'a call inside a call argument is checked on its own',
      code: `${P}f(a.slice(1, Infinity));`,
      errors: error,
    },
    {
      name: 'the report points at the end argument',
      code: `${P}a.slice(1, Infinity);`,
      errors: [
        { messageId: 'unnecessarySliceEnd' as const, line: 2, column: 12 },
      ],
    },
  ],
});
