/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnusedIteratorHelper } from '../../rules/maintainability/no-unused-iterator-helper';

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

const error = [{ messageId: 'unusedHelper' as const }];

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

/** An array receiver proven or refused becomes an iterator through values(). */
const valuesMap = (r: string) => `${r}.values().map(f);`;

/** Iterators the rule can prove are builtin. */
const PROVEN: Array<[string, string]> = [
  ['Iterator.from', 'Iterator.from(xs)'],
  ['values() of an array literal', '[1, 2].values()'],
  ['keys() of an array literal', '[1, 2].keys()'],
  ['entries() of an array literal', '[1, 2].entries()'],
  ['values() of Array.from', 'Array.from(x).values()'],
  ['values() of an asserted array', '([] as number[]).values()'],
  ['an asserted Iterator.from', '(Iterator.from(xs) as Iterator<number>)'],
  ['a helper chain', 'Iterator.from(xs).filter(g)'],
  ['a longer helper chain', '[1].values().filter(g).take(2)'],
];

/** Receivers the rule cannot prove are iterators with lazy helpers. */
const UNPROVEN: Array<[string, string]> = [
  ['an unresolved identifier', 'x'],
  ['a member of this', 'this.items'],
  ['an array literal (arrays have an eager map)', '[1, 2]'],
  ['a constructed object', 'new Foo()'],
  ['a call of an unknown function', 'foo(x)'],
  ['a call of an unknown method', 'a.b(x)'],
  ['a dynamic subscript call', 'a[k](x)'],
  ['values() of an unresolved receiver', 'x.values()'],
  ['values() with an argument', '[1].values(1)'],
  ['keys() of a string', "'abc'.keys()"],
  ['Array.from', 'Array.from(x)'],
  ['an unknown static from', 'Foo.from(x)'],
  ['from on a call result', 'foo().from(x)'],
  ['a shadowed Iterator', 'function Iterator() {} Iterator.from(x)'],
  ['a map with no callback', 'Iterator.from(x).map()'],
  ['a method that is not a lazy helper', 'Iterator.from(x).toArray()'],
  ['an optional receiver call', 'Iterator.from(x)?.filter(g)'],
  ['an optional receiver member call', 'Iterator.from(x).filter?.(g)'],
  ['an optional values call', '[1].values?.()'],
  ['an optional values member', '[1]?.values()'],
  ['a spread-free dynamic key chain', 'Iterator.from(x)[k](g)'],
];

ruleTester.run('no-unused-iterator-helper', noUnusedIteratorHelper, {
  valid: [
    {
      name: 'a number literal is not an array',
      code: '(5).values().map(g);',
    },
    {
      name: 'an unproven string call result',
      code: "Boolean(x).split(',').values().map(g);",
    },
    {
      name: 'a sequence callee',
      code: '(0, f)(x).values().map(g);',
    },
    {
      name: 'a computed call callee',
      code: '[1][k](x).values().map(g);',
    },
    {
      name: 'a string method with no known result',
      code: "'a'.toString().values().map(g);",
    },
    ...UNPROVEN.map(([name, receiver]) => ({
      name: `${name} is not a proven iterator`,
      code: `${receiver}.map(f);`,
    })),
    ...refusedReceivers(valuesMap, '[1]'),
    { name: 'an array map is eager', code: '[1].map(f);' },
    {
      name: 'a result that is assigned',
      code: 'const it = Iterator.from(xs).map(f);',
    },
    {
      name: 'a result that is returned',
      code: 'function g() { return Iterator.from(xs).map(f); }',
    },
    {
      name: 'a result that is consumed',
      code: 'Iterator.from(xs).map(f).toArray();',
    },
    {
      name: 'a result consumed by forEach',
      code: 'Iterator.from(xs).forEach(f);',
    },
    {
      name: 'a result consumed by a for-of loop',
      code: 'for (const x of Iterator.from(xs).map(f)) g(x);',
    },
    { name: 'a result passed on', code: 'g(Iterator.from(xs).map(f));' },
    {
      name: 'a statement that is only the iterator',
      code: 'Iterator.from(xs);',
    },
    { name: 'a statement that is only values()', code: '[1].values();' },
    { name: 'an optional discarded call', code: 'Iterator.from(xs).map?.(f);' },
    { name: 'a dynamic method name', code: 'Iterator.from(xs)[m](f);' },
    { name: 'a bare function call', code: 'map(f);' },
    { name: 'a non-call statement', code: 'Iterator.from(xs).length;' },
    { name: 'a sequence statement', code: '(Iterator.from(xs).map(f), g());' },
    {
      name: 'a type assertion around the call',
      code: 'Iterator.from(xs).map(f) as unknown;',
    },
    {
      name: 'an explicit discard with void',
      code: 'void Iterator.from(xs).map(f);',
    },
    {
      name: 'a user-defined map on a class instance',
      code: 'class Box { map(f: () => void) { f(); } }\nconst box = new Box();\nbox.map(f);',
    },
    {
      name: 'a user-defined values() returning a class with map',
      code: 'const o = { values() { return { map(f: () => void) { f(); } }; } };\no.values().map(f);',
    },
    {
      name: 'a computed key is not a call',
      code: "const o = { ['take']: 1 }; o.take;",
    },
    {
      name: 'a sequence receiver is not looked through',
      code: '(0, Iterator.from(xs)).map(f);',
    },
  ],
  invalid: [
    {
      name: 'a split result of a string annotation',
      code: "function f(a: string) { a.split(',').values().map(g); }",
      errors: error,
    },
    {
      name: 'a split result of a template literal',
      code: "`a`.split(',').values().map(g);",
      errors: error,
    },
    {
      name: 'a split result of a string literal',
      code: "'a'.split(',').values().map(g);",
      errors: error,
    },
    {
      name: 'a split result of String()',
      code: "String(x).split(',').values().map(g);",
      errors: error,
    },
    ...(['map', 'filter', 'flatMap', 'take', 'drop'] as const).map(
      (method) => ({
        name: `the discarded result of ${method}`,
        code: `Iterator.from(xs).${method}(f);`,
        errors: [{ messageId: 'unusedHelper' as const, data: { method } }],
      }),
    ),
    ...PROVEN.map(([name, receiver]) => ({
      name: `a discarded map on ${name}`,
      code: `${receiver}.map(f);`,
      errors: error,
    })),
    ...provenReceivers(valuesMap, '[1]', 'string[]').map((c) => ({
      ...c,
      errors: error,
    })),
    {
      name: 'string subscripts spell the same calls',
      code: "Iterator['from'](xs)['map'](f);",
      errors: error,
    },
    {
      name: 'a template-literal subscript',
      code: '[1][`values`]()[`filter`](f);',
      errors: error,
    },
    {
      name: 'a comment inside the call',
      code: 'Iterator.from(xs).map(/* lazy */ f);',
      errors: error,
    },
    {
      name: 'a statement in a block',
      code: 'if (x) { Iterator.from(xs).take(1); }',
      errors: error,
    },
    {
      name: 'the report points at the method name',
      code: 'Iterator.from(xs).map(f);',
      errors: [
        {
          messageId: 'unusedHelper' as const,
          line: 1,
          column: 19,
          endColumn: 22,
        },
      ],
    },
  ],
});
