/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnusedBuiltinMethodReturn } from '../../rules/maintainability/no-unused-builtin-method-return';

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

const error = [{ messageId: 'unusedReturn' as const }];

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

const mapCall = (r: string) => `${r}.map(f);`;

/** Every non-mutating method the rule knows. */
const METHODS = [
  'at',
  'concat',
  'entries',
  'every',
  'filter',
  'find',
  'findIndex',
  'findLast',
  'findLastIndex',
  'flat',
  'flatMap',
  'includes',
  'indexOf',
  'join',
  'keys',
  'lastIndexOf',
  'map',
  'slice',
  'some',
  'toReversed',
  'toSorted',
  'toSpliced',
  'values',
  'with',
];

/** Receivers the rule can prove are a builtin array. */
const PROVEN: Array<[string, string]> = [
  ['an array literal', '[1, 2]'],
  ['an array literal with a hole', '[, 1]'],
  ['an array literal with a spread', '[...xs]'],
  ['Array.from', 'Array.from(x)'],
  ['Array.of', 'Array.of(1)'],
  ['Object.keys', 'Object.keys(o)'],
  ['Object.values', 'Object.values(o)'],
  ['Object.entries', 'Object.entries(o)'],
  ['a split of a string literal', "'a b'.split(' ')"],
  ['an array chain', '[1].filter(f)'],
  ['a type assertion', '([] as number[])'],
  ['a non-null assertion', '[1]!'],
];

/** Receivers the rule cannot prove: any object may have its own `map`. */
const UNPROVEN: Array<[string, string]> = [
  ['an unresolved identifier', 'x'],
  ['a member of this', 'this.items'],
  ['a constructed object', 'new Foo()'],
  ['a call of an unknown function', 'foo(x)'],
  ['a call of an unknown method', 'a.b(x)'],
  ['an immediately invoked function', '(() => [])()'],
  ['a dynamic subscript call', 'a[k](x)'],
  ['a string literal', "'abc'"],
  ['an optional call callee', '[1]?.slice(0)'],
  ['an optional call', '[1].slice?.(0)'],
  ['a number literal', '(1)'],
  ['an array method that is not in the table', '[1].reduce(f)'],
  ['a Number() call', 'Number(x)'],
];

ruleTester.run('no-unused-builtin-method-return', noUnusedBuiltinMethodReturn, {
  valid: [
    ...UNPROVEN.map(([name, receiver]) => ({
      name: `${name} is not proven to be an array`,
      code: mapCall(receiver),
    })),
    ...refusedReceivers(mapCall, '[1]'),
    { name: 'forEach is the right call for effects', code: '[1].forEach(f);' },
    { name: 'push mutates', code: '[1].push(2);' },
    { name: 'sort mutates', code: '[1].sort();' },
    { name: 'reverse mutates', code: '[1].reverse();' },
    { name: 'splice mutates', code: '[1].splice(0, 1);' },
    { name: 'fill mutates', code: '[1].fill(0);' },
    { name: 'a result that is assigned', code: 'const x = [1].map(f);' },
    {
      name: 'a result that is returned',
      code: 'function g() { return [1].map(f); }',
    },
    {
      name: 'a result that is returned from an arrow',
      code: 'const g = () => [1].map(f);',
    },
    { name: 'a result that is passed on', code: 'h([1].map(f));' },
    {
      name: 'a result that is chained into a mutation',
      code: '[1].map(f).forEach(g);',
    },
    { name: 'an explicit discard with void', code: 'void [1].map(f);' },
    {
      name: 'a result used in a condition',
      code: 'if ([1].includes(x)) { g(); }',
    },
    {
      name: 'a result used in a logical expression',
      code: '[1].includes(x) && g();',
    },
    {
      name: 'a result that is awaited',
      code: 'async function g() { await [1].map(f); }',
    },
    { name: 'an optional member', code: '[1]?.map(f);' },
    { name: 'an optional call', code: '[1].map?.(f);' },
    { name: 'a dynamic subscript', code: '[1][m](f);' },
    { name: 'a bare function call', code: 'map(f);' },
    { name: 'a non-call statement', code: '[1].length;' },
    { name: 'a sequence statement', code: '([1].map(f), g());' },
    {
      name: 'a type assertion around the call',
      code: '[1].map(f) as unknown;',
    },
    {
      name: 'a user-defined map on a class instance',
      code: 'class Box { map(f: () => void) { f(); } }\nconst box = new Box();\nbox.map(f);',
    },
    {
      name: 'a user-defined map on an object literal',
      code: 'const o = { map(f: () => void) { f(); } };\no.map(f);',
    },
    {
      name: 'a computed key is not a call',
      code: "const o = { ['map']: 1 }; o.map;",
    },
    {
      name: 'a sequence receiver is not looked through',
      code: '(0, [1]).map(f);',
    },
  ],
  invalid: [
    {
      name: 'a split result of a string annotation',
      code: "function f(a: string) { a.split(',').map(f); }",
      errors: error,
    },
    {
      name: 'a split result of a template literal',
      code: "`a`.split(',').map(f);",
      errors: error,
    },
    ...METHODS.map((method) => ({
      name: `the discarded result of ${method}`,
      code: `[1, 2].${method}(f);`,
      errors: [{ messageId: 'unusedReturn' as const, data: { method } }],
    })),
    ...PROVEN.map(([name, receiver]) => ({
      name: `a discarded map on ${name}`,
      code: mapCall(receiver),
      errors: error,
    })),
    ...provenReceivers(mapCall, '[1]', 'string[]').map((c) => ({
      ...c,
      errors: error,
    })),
    {
      name: 'string subscripts spell the same call',
      code: "[1]['map'](f);",
      errors: error,
    },
    {
      name: 'a template-literal subscript',
      code: '[1][`filter`](f);',
      errors: error,
    },
    {
      name: 'a comment inside the call',
      code: '[1].map(/* nothing uses it */ f);',
      errors: error,
    },
    {
      name: 'a statement in a block',
      code: 'if (x) { [1].map(f); }',
      errors: error,
    },
    {
      name: 'the report points at the method name',
      code: '[1].map(f);',
      errors: [
        {
          messageId: 'unusedReturn' as const,
          line: 1,
          column: 5,
          endColumn: 8,
        },
      ],
    },
  ],
});
