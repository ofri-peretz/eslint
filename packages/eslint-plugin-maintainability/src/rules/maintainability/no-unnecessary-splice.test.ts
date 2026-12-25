/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnnecessarySplice } from '../../rules/maintainability/no-unnecessary-splice';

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

const P = 'const a = [1, 2];\n';
const only = (messageId: string) => [{ messageId: messageId as 'noOp' }];

/** Receivers the rule can prove are a builtin array. */
const PROVEN: Array<[string, string]> = [
  ['an array literal', '[1, 2]'],
  ['an array literal with a hole', '[, 1]'],
  ['Array.from', 'Array.from(x)'],
  ['Object.keys', 'Object.keys(o)'],
  ['a split of a string literal', "'a b'.split(' ')"],
  ['a split of a template literal', '`a b`.split(" ")'],
  ['a split of a String() call', "String(x).split(',')"],
  ['an array chain', '[1].map(f)'],
  ['a type assertion', '([] as number[])'],
  ['a non-null assertion', '[1]!'],
];

/** Receivers the rule cannot prove: they may be anything with a splice method. */
const UNPROVEN: Array<[string, string]> = [
  ['an unresolved identifier', 'x'],
  ['a member of this', 'this.items'],
  ['a constructed object', 'new Foo()'],
  ['a call of an unknown function', 'foo(x)'],
  ['a Number() call', 'Number(x)'],
  ['an immediately invoked function', '(() => [])()'],
  ['a dynamic subscript call', 'a[k](x)'],
  ['an array method that is not in the table', '[1].find(f)'],
  ['a string literal', "'abc'"],
  ['a string chain', "'abc'.trim()"],
  ['a number literal', '(1)'],
  ['a sequence expression', '(0, [1])'],
  ['an optional call callee', '[1]?.map(f)'],
  ['an optional call', '[1].map?.(f)'],
  ['an object literal', '({})'],
];

ruleTester.run('no-unnecessary-splice', noUnnecessarySplice, {
  valid: [
    ...UNPROVEN.map(([name, receiver]) => ({
      name: `${name} is not proven to be an array`,
      code: `${receiver}.splice();`,
    })),
    {
      name: 'a var declared twice',
      code: 'var a = [1]; var a = [2]; a.splice();',
    },
    { name: 'a let binding can change', code: 'let a = [1]; a.splice();' },
    { name: 'an unannotated parameter', code: 'function f(a) { a.splice(); }' },
    {
      name: 'an unknown annotation',
      code: 'function f(a: Foo) { a.splice(); }',
    },
    {
      name: 'a string annotation has no splice',
      code: 'function f(a: string) { a.splice(); }',
    },
    {
      name: 'a number annotation',
      code: 'function f(a: number) { a.splice(); }',
    },
    { name: 'a destructured binding', code: 'const { a } = o; a.splice();' },
    { name: 'a for-of binding', code: 'for (const a of xs) a.splice();' },
    { name: 'an import binding', code: "import a from 'x'; a.splice();" },
    {
      name: 'a self-referencing const stops resolving',
      code: 'const a = a.slice(0); a.splice();',
    },
    {
      name: 'a shadowed Array.from',
      code: 'const Array = { from: f }; Array.from(x).splice();',
    },
    {
      name: 'a shadowed String()',
      code: 'function String() {} String(x).split(",").length; String(x).splice();',
    },
    {
      name: 'a user-defined splice on a class instance',
      code: 'class List { splice(a: number, b: number) { return [a, b]; } }\nconst list = new List();\nlist.splice(0, 1);',
    },
    { name: 'splice with one non-zero argument', code: `${P}a.splice(1);` },
    { name: 'splice from a variable', code: `${P}a.splice(i);` },
    { name: 'a count that is used', code: `${P}a.splice(1, 2);` },
    { name: 'a count that is not a literal', code: `${P}a.splice(1, n);` },
    { name: 'a count that is a string', code: `${P}a.splice(1, 'x');` },
    { name: 'a unary plus count', code: `${P}a.splice(1, +1);` },
    { name: 'a negated variable count', code: `${P}a.splice(1, -n);` },
    { name: 'a negated string count', code: `${P}a.splice(1, -'x');` },
    {
      name: 'a bigint start with a zero count throws',
      code: `${P}a.splice(0n, 0);`,
    },
    { name: 'a negated bigint count', code: `${P}a.splice(0, -1n);` },
    { name: 'removing from the middle', code: `${P}a.splice(1, 1);` },
    { name: 'removing two from the front', code: `${P}a.splice(0, 2);` },
    { name: 'the length of another array', code: `${P}a.splice(0, b.length);` },
    {
      name: 'another property of the same array',
      code: `${P}a.splice(0, a.size);`,
    },
    {
      name: 'the length of a nested member',
      code: `${P}a.splice(0, a.b.length);`,
    },
    {
      name: 'an array literal length is not compared by text',
      code: '[1, 2].splice(0, [1, 2].length);',
    },
    {
      name: 'a last index that is not a length',
      code: `${P}a.splice(x + 1, 1);`,
    },
    {
      name: 'a last index of length minus two',
      code: `${P}a.splice(a.length - 2, 1);`,
    },
    {
      name: 'a last index of another array',
      code: `${P}a.splice(b.length - 1, 1);`,
    },
    {
      name: 'removing one from the back with a variable',
      code: `${P}a.splice(x, 1);`,
    },
    { name: 'removing two from the back', code: `${P}a.splice(-1, 2);` },
    { name: 'removing from -2', code: `${P}a.splice(-2, 1);` },
    { name: 'inserting in the middle', code: `${P}a.splice(1, 0, x);` },
    {
      name: 'inserting with a non-literal count',
      code: `${P}a.splice(0, n, x);`,
    },
    {
      name: 'inserting at the length of another array',
      code: `${P}a.splice(b.length, 0, x);`,
    },
    { name: 'appending while removing', code: `${P}a.splice(a.length, 1, x);` },
    {
      name: 'appending an item that may change the array',
      code: `${P}a.splice(a.length, 0, f());`,
    },
    { name: 'a spread start', code: `${P}a.splice(...r);` },
    { name: 'a spread count', code: `${P}a.splice(0, ...r);` },
    { name: 'an optional call', code: `${P}a.splice?.();` },
    { name: 'an optional member', code: `${P}a?.splice();` },
    { name: 'a dynamic subscript', code: `${P}a[m]();` },
    { name: 'a bare function call', code: 'splice();' },
    { name: 'another method', code: `${P}a.slice();` },
    {
      name: 'a removed element that is used',
      code: `${P}const x = a.splice(0, 1);`,
    },
    {
      name: 'a removed element that is returned',
      code: `${P}function f() { return a.splice(-1, 1); }`,
    },
    { name: 'a removed list that is used', code: `${P}const x = a.splice(0);` },
    { name: 'a statement inside a sequence', code: `${P}(a.splice(0, 1), b);` },
    {
      name: 'a type assertion around the call',
      code: `${P}a.splice(0, 1) as unknown;`,
    },
    {
      name: 'a computed key is not a call',
      code: "const o = { ['splice']: 1 }; o.splice;",
    },
    {
      name: 'a sequence receiver is not looked through',
      code: `${P}(0, a).splice();`,
    },
  ],
  invalid: [
    ...PROVEN.map(([name, receiver]) => ({
      name: `a bare splice() on ${name}`,
      code: `${receiver}.splice();`,
      errors: only('noOp'),
    })),
    {
      name: 'a no-op whose value is used',
      code: `${P}const x = a.splice();`,
      errors: only('noOp'),
    },
    {
      name: 'a zero count with an unknown start',
      code: `${P}a.splice(i, 0);`,
      errors: only('noOp'),
    },
    {
      name: 'a negative count',
      code: `${P}a.splice(1, -1);`,
      errors: only('noOp'),
    },
    {
      name: 'a zero count whose value is used',
      code: `${P}const x = a.splice(1, 0);`,
      errors: only('noOp'),
    },
    {
      name: 'splice(0) empties the array',
      code: `${P}a.splice(0);`,
      errors: only('empty'),
    },
    {
      name: 'splice(-0) empties the array',
      code: `${P}a.splice(-0);`,
      errors: only('empty'),
    },
    {
      name: 'splice(0, a.length) empties the array',
      code: `${P}a.splice(0, a.length);`,
      errors: only('empty'),
    },
    {
      name: 'splice(0, 1) is shift',
      code: `${P}a.splice(0, 1);`,
      errors: only('shift'),
    },
    {
      name: 'splice(0, 0, x) is unshift',
      code: `${P}a.splice(0, 0, x, y);`,
      errors: only('unshift'),
    },
    {
      name: 'unshift with a spread item',
      code: `${P}a.splice(0, -1, ...xs);`,
      errors: only('unshift'),
    },
    {
      name: 'splice(-1, 1) is pop',
      code: `${P}a.splice(-1, 1);`,
      errors: only('pop'),
    },
    {
      name: 'splice(a.length - 1, 1) is pop',
      code: `${P}a.splice(a.length - 1, 1);`,
      errors: only('pop'),
    },
    {
      name: 'splice(a.length, 0, x) is push',
      code: `${P}a.splice(a.length, 0, x, 1);`,
      errors: only('push'),
    },
    {
      name: 'string subscripts spell the same call',
      code: `${P}a['splice'](a['length'], 0, x);`,
      errors: only('push'),
    },
    {
      name: 'a template-literal subscript',
      code: `${P}a[\`splice\`](0, 1);`,
      errors: only('shift'),
    },
    {
      name: 'a comment inside the call',
      code: `${P}a.splice(0, /* the first one */ 1);`,
      errors: only('shift'),
    },
    {
      name: 'a parenthesised receiver',
      code: `${P}(a).splice(0, 1);`,
      errors: only('shift'),
    },
    {
      name: 'a statement in a block',
      code: `${P}if (x) { a.splice(0); }`,
      errors: only('empty'),
    },
    {
      name: 'type assertions around the receiver and the length',
      code: 'function f(a: string[]) { a.splice(a!.length, 0, 1); (a as string[]).splice(0, 1); }',
      errors: [{ messageId: 'push' }, { messageId: 'shift' }],
    },
    {
      name: 'an annotated array parameter',
      code: 'function f(a: string[]) { a.splice(0, 1); }',
      errors: only('shift'),
    },
    {
      name: 'a const alias of a const array',
      code: `${P}const b = a; b.splice(0, 1);`,
      errors: only('shift'),
    },
    {
      name: 'the report points at the method name',
      code: `${P}a.splice(0, 1);`,
      errors: [{ messageId: 'shift', line: 2, column: 3, endColumn: 9 }],
    },
  ],
});
