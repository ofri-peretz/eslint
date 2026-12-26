/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUselessBooleanCast } from '../../rules/maintainability/no-useless-boolean-cast';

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

const error = [{ messageId: 'uselessCast' as const }];

/**
 * Receivers the proof must refuse. `use(r)` is a statement the rule would
 * report if `r` were proven; `init` is a literal of the kind the rule needs.
 */
const refusedReceivers = (use: (r: string) => string, init: string) => [
  {
    name: 'a var declared twice',
    code: `var a = ${init}; var a = ${init}; ${use('a')}`,
  },
  { name: 'a let binding can change', code: `let a = ${init}; ${use('a')}` },
  { name: 'an unannotated parameter', code: `function f(a) { ${use('a')} }` },
  { name: 'an unknown annotation', code: `function f(a: Foo) { ${use('a')} }` },
  {
    name: 'a number annotation',
    code: `function f(a: number) { ${use('a')} }`,
  },
  {
    name: 'an any-annotated const',
    code: `const a: any = ${init}; ${use('a')}`,
  },
  { name: 'a destructured binding', code: `const { a } = o; ${use('a')}` },
  { name: 'a for-of binding', code: `for (const a of xs) { ${use('a')} }` },
  { name: 'an import binding', code: `import a from 'x'; ${use('a')}` },
  {
    name: 'a self-referencing const stops resolving',
    code: `const a = a.slice(0); ${use('a')}`,
  },
  {
    name: 'a shadowed Array.from',
    code: `const Array = { from: f }; ${use('Array.from(x)')}`,
  },
  {
    name: 'a shadowed String()',
    code: `function String() {} ${use('String(x)')}`,
  },
];

/** Receivers the proof must accept, spelled through bindings and annotations. */
const provenReceivers = (
  use: (r: string) => string,
  init: string,
  annotation: string,
) => [
  {
    name: 'an annotated parameter',
    code: `function f(a: ${annotation}) { ${use('a')} }`,
  },
  {
    name: 'a const alias of a const',
    code: `const a = ${init}; const b = a; ${use('b')}`,
  },
  {
    name: 'a const that holds a chain result',
    code: `const a = ${init}; const b = a.slice(0); ${use('b')}`,
  },
  {
    name: 'a const used inside a nested function',
    code: `const a = ${init}; function f() { ${use('a')} }`,
  },
];

const filterCast = (r: string) => `${r}.filter(item => !!item.ok);`;

const METHODS = [
  'every',
  'filter',
  'find',
  'findIndex',
  'findLast',
  'findLastIndex',
  'some',
];

/** Receivers the rule can prove are a builtin array. */
const PROVEN: Array<[string, string]> = [
  ['an array literal', '[1, 2]'],
  ['an array literal with a hole', '[, 1]'],
  ['Array.from', 'Array.from(x)'],
  ['Object.entries', 'Object.entries(o)'],
  ['a split of a string literal', "'a b'.split(' ')"],
  ['an array chain', '[1].map(f)'],
  ['a type assertion', '([] as number[])'],
  ['a non-null assertion', '[1]!'],
];

/** Receivers the rule cannot prove: any object may have its own `filter`. */
const UNPROVEN: Array<[string, string]> = [
  ['an unresolved identifier', 'x'],
  ['a member of this', 'this.items'],
  ['a constructed object', 'new Foo()'],
  ['a call of an unknown function', 'foo(x)'],
  ['an immediately invoked function', '(() => [])()'],
  ['a dynamic subscript call', 'a[k](x)'],
  ['a string literal', "'abc'"],
  ['an optional call callee', '[1]?.slice(0)'],
  ['an optional call', '[1].slice?.(0)'],
  ['a number literal', '(1)'],
  ['a Number() call', 'Number(x)'],
];

ruleTester.run('no-useless-boolean-cast', noUselessBooleanCast, {
  valid: [
    {
      name: 'a cast that a type predicate needs to stay a boolean',
      code: '[1, 2].filter((v): v is number => Boolean(v));',
      filename: 'x.ts',
    },
    {
      name: 'a double negation that gives the declared boolean return',
      code: '[1, 2].filter((v): boolean => !!v);',
      filename: 'x.ts',
    },
    {
      name: 'a returned cast in a function declared to return boolean',
      code: '[1, 2].some(function (v): boolean { return Boolean(v); });',
      filename: 'x.ts',
    },
    {
      name: 'a string method with no known result',
      code: "'a'.toString().filter(item => !!item.ok);",
    },
    ...UNPROVEN.map(([name, receiver]) => ({
      name: `${name} is not proven to be an array`,
      code: filterCast(receiver),
    })),
    ...refusedReceivers(filterCast, '[1]'),
    { name: 'a callback with no cast', code: '[1].filter(item => item.ok);' },
    {
      name: 'a comparison is not a cast',
      code: '[1].filter(item => item.ok === true);',
    },
    {
      name: 'a single negation is not a cast',
      code: '[1].filter(item => !item.ok);',
    },
    {
      name: 'a negation of another unary operator',
      code: '[1].filter(item => !-item.ok);',
    },
    { name: 'another unary operator', code: '[1].filter(item => -item.ok);' },
    {
      name: 'a cast that is only part of the result',
      code: '[1].filter(item => !!item.ok && item.on);',
    },
    {
      name: 'a cast in a branch of a conditional',
      code: '[1].filter(item => (item.a ? !!item.b : item.c));',
    },
    {
      name: 'a cast that is not returned',
      code: '[1].filter(item => { const ok = !!item.ok; return ok; });',
    },
    {
      name: 'a block with no return value',
      code: '[1].filter(item => { return; });',
    },
    {
      name: 'a block that returns a non-cast',
      code: '[1].filter(item => { return item.ok; });',
    },
    {
      name: 'Boolean with two arguments',
      code: '[1].filter(item => Boolean(item.a, item.b));',
    },
    { name: 'Boolean with no argument', code: '[1].filter(() => Boolean());' },
    {
      name: 'Boolean with a spread argument',
      code: '[1].filter(item => Boolean(...item.a));',
    },
    {
      name: 'an optional Boolean call',
      code: '[1].filter(item => Boolean?.(item.a));',
    },
    {
      name: 'a member named Boolean',
      code: '[1].filter(item => item.Boolean(item.a));',
    },
    {
      name: 'another global function',
      code: '[1].filter(item => String(item.a));',
    },
    {
      name: 'a shadowed Boolean',
      code: 'function Boolean(x) { return x; }\n[1].filter(item => Boolean(item.a));',
    },
    {
      name: 'the bare coercion wrapper is left to another rule',
      code: '[1].filter(item => !!item);',
    },
    {
      name: 'the bare Boolean wrapper is left to another rule',
      code: '[1].filter(item => Boolean(item));',
    },
    {
      name: 'the bare wrapper through a type assertion',
      code: '[1].filter((item: unknown) => Boolean(item as boolean));',
    },
    {
      name: 'the bare wrapper in a block',
      code: '[1].filter(function (item) { return !!item; });',
    },
    {
      name: 'a method that is not a predicate',
      code: '[1].map(item => !!item.ok);',
    },
    {
      name: 'forEach ignores the result',
      code: '[1].forEach(item => !!item.ok);',
    },
    { name: 'a dynamic method name', code: '[1][m](item => !!item.ok);' },
    { name: 'an optional member', code: '[1]?.filter(item => !!item.ok);' },
    { name: 'an optional call', code: '[1].filter?.(item => !!item.ok);' },
    { name: 'a bare function call', code: 'filter(item => !!item.ok);' },
    {
      name: 'an async callback returns a promise',
      code: '[1].filter(async item => !!item.ok);',
    },
    {
      name: 'a generator callback returns an iterator',
      code: '[1].filter(function* (item) { return !!item.ok; });',
    },
    {
      name: 'a callback that is not the first argument',
      code: '[1].filter(g, item => !!item.ok);',
    },
    {
      name: 'a callback with a third argument',
      code: '[1].filter(item => !!item.ok, a, b);',
    },
    {
      name: 'a function that is not passed as an argument',
      code: 'const g = (item: { ok: boolean }) => !!item.ok;',
    },
    {
      name: 'a function declaration',
      code: 'function g(item: { ok: boolean }) { return !!item.ok; }',
    },
    {
      name: 'a callback with two parameters that returns a wrapper of the first',
      code: '[1].filter(g, (item, i) => !!i);',
    },
    {
      name: 'a cast returned by a function nested in the callback',
      code: '[1].filter(item => { const g = () => !!item.ok; return g(); });',
    },
    {
      name: 'a return inside a nested function of another call',
      code: '[1].filter(item => { list.forEach(function () { return !!item.ok; }); return item.on; });',
    },
    {
      name: 'a class method that returns a cast',
      code: 'class A { m(item: { ok: boolean }) { return !!item.ok; } }',
    },
    {
      name: 'a cast wrapped in a type assertion',
      code: '[1].filter(item => (!!item.ok) as boolean);',
    },
    {
      name: 'a cast wrapped in a non-null assertion',
      code: '[1].filter(item => (!!item.ok)!);',
    },
    {
      name: 'a cast with a satisfies wrapper',
      code: '[1].filter(item => (Boolean(item.ok)) satisfies boolean);',
    },
    {
      name: 'a sequence expression result',
      code: '[1].filter(item => (g(), !!item.ok));',
    },
    {
      name: 'a user-defined filter on a class instance',
      code: 'class Box { filter(f: (x: number) => boolean) { return f(1); } }\nconst box = new Box();\nbox.filter(item => !!item.ok);',
    },
    {
      name: 'a computed key is not a call',
      code: "const o = { ['filter']: 1 }; o.filter;",
    },
  ],
  invalid: [
    {
      name: 'a split result of a string annotation',
      code: "function f(a: string) { a.split(',').filter(item => !!item.ok); }",
      errors: error,
    },
    {
      name: 'a split result of a template literal',
      code: "`a`.split(',').filter(item => !!item.ok);",
      errors: error,
    },
    ...METHODS.map((method) => ({
      name: `a double negation returned to ${method}`,
      code: `[1, 2].${method}(item => !!item.ok);`,
      errors: [
        { messageId: 'uselessCast' as const, data: { label: '!!', method } },
      ],
    })),
    ...PROVEN.map(([name, receiver]) => ({
      name: `a cast returned to filter on ${name}`,
      code: filterCast(receiver),
      errors: error,
    })),
    ...provenReceivers(filterCast, '[1]', 'string[]').map((c) => ({
      ...c,
      errors: error,
    })),
    {
      name: 'Boolean() names itself in the message data',
      code: '[1].some(item => Boolean(item.ok));',
      errors: [
        {
          messageId: 'uselessCast' as const,
          data: { label: 'Boolean()', method: 'some' },
        },
      ],
    },
    {
      name: 'a triple negation is a cast of a negation',
      code: '[1].filter(item => !!!item.ok);',
      errors: error,
    },
    {
      name: 'a non-null assertion inside the cast',
      code: '[1].filter(item => !!item.ok!);',
      errors: error,
    },
    {
      name: 'a return statement in a block',
      code: '[1].filter(item => { return !!item.ok; });',
      errors: error,
    },
    {
      name: 'a return in a function expression',
      code: '[1].find(function (item) { return Boolean(item.ok); });',
      errors: error,
    },
    {
      name: 'one report per returned cast',
      code: '[1].filter(item => { if (item.a) { return !!item.b; } return !!item.c; });',
      errors: [
        { messageId: 'uselessCast' as const },
        { messageId: 'uselessCast' as const },
      ],
    },
    {
      name: 'a callback with a thisArg',
      code: '[1].filter(item => !!item.ok, ctx);',
      errors: error,
    },
    {
      name: 'a callback with several parameters',
      code: '[1].filter((item, i) => !!item);',
      errors: error,
    },
    {
      name: 'a destructured parameter',
      code: '[1].filter(({ ok }) => !!ok);',
      errors: error,
    },
    {
      name: 'a cast of another variable than the parameter',
      code: '[1].filter(item => !!flag);',
      errors: error,
    },
    {
      name: 'a cast of a member of the parameter',
      code: '[1].filter(item => Boolean(item.ok));',
      errors: error,
    },
    {
      name: 'a cast of a parameter-less callback',
      code: '[1].filter(() => !!flag);',
      errors: error,
    },
    {
      name: 'string subscripts spell the same call',
      code: "[1]['filter'](item => !!item.ok);",
      errors: error,
    },
    {
      name: 'a template-literal subscript',
      code: '[1][`some`](item => !!item.ok);',
      errors: error,
    },
    {
      name: 'a comment inside the cast',
      code: '[1].filter(item => !! /* coerced */ item.ok);',
      errors: error,
    },
    {
      name: 'a type assertion inside the cast',
      code: '[1].filter(item => !!(item.ok as boolean));',
      errors: error,
    },
    {
      name: 'a typed parameter',
      code: '[1].filter((item: { ok: boolean }) => !!item.ok);',
      errors: error,
    },
    {
      name: 'the report points at the cast',
      code: '[1].filter(item => !!item.ok);',
      errors: [
        {
          messageId: 'uselessCast' as const,
          line: 1,
          column: 20,
          endColumn: 29,
        },
      ],
    },
  ],
});
