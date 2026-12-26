/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnnecessaryStringTrim } from '../../rules/maintainability/no-unnecessary-string-trim';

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

const error = [{ messageId: 'unnecessaryTrim' as const }];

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

const startsWith = (r: string) => `${r}.trim().startsWith('x');`;

/** Receivers the rule can prove are a builtin string. */
const PROVEN: Array<[string, string]> = [
  ['a string literal', "'abc'"],
  ['a template literal', '`a ${b}`'],
  ['a String() call', 'String(x)'],
  ['a trim chain', "'a'.trim()"],
  ['a join result', '[1, 2].join()'],
  ['a type assertion', "('a' as string)"],
  ['a non-null assertion', "'a'!"],
];

/** Receivers the rule cannot prove: any object may have its own trim(). */
const UNPROVEN: Array<[string, string]> = [
  ['an unresolved identifier', 'x'],
  ['a member of this', 'this.name'],
  ['a constructed object', 'new Foo()'],
  ['a call of an unknown function', 'foo(x)'],
  ['a call of an unknown method', 'a.b(x)'],
  ['an immediately invoked function', '(() => "a")()'],
  ['a dynamic subscript call', 'a[k](x)'],
  ['an array literal', '[1]'],
  ['an array method that is not in the table', '[1].find(f)'],
  ['a number literal', '(1)'],
  ['an optional call callee', "'a'?.trim()"],
  ['an optional call', "'a'.trim?.()"],
  ['a Number() call', 'Number(x)'],
];

ruleTester.run('no-unnecessary-string-trim', noUnnecessaryStringTrim, {
  valid: [
    {
      name: 'an array annotation is not a string',
      code: "function f(a: string[]) { a.trim().startsWith('x'); }",
    },
    ...UNPROVEN.map(([name, receiver]) => ({
      name: `${name} is not proven to be a builtin string`,
      code: `${receiver}.trim().startsWith('x');`,
    })),
    ...refusedReceivers(startsWith, "'abc'"),
    {
      name: 'a search with trailing whitespace',
      code: "'a'.trim().startsWith('x ');",
    },
    {
      name: 'a search with a trailing newline',
      code: "'a'.trim().startsWith('x\\n');",
    },
    {
      name: 'an end search with leading whitespace',
      code: "'a'.trim().endsWith(' x');",
    },
    {
      name: 'an end search with a leading tab in a template',
      code: "'a'.trim().endsWith(`\\tx`);",
    },
    {
      name: 'a search that is only whitespace',
      code: "'a'.trim().startsWith(' ');",
    },
    { name: 'a dynamic search', code: "'a'.trim().startsWith(x);" },
    {
      name: 'a template search with an expression',
      code: "'a'.trim().startsWith(`${x}`);",
    },
    { name: 'a number search', code: "'a'.trim().startsWith(1);" },
    { name: 'a spread search', code: "'a'.trim().startsWith(...xs);" },
    { name: 'no search', code: "'a'.trim().startsWith();" },
    { name: 'a position argument', code: "'a'.trim().startsWith('x', 1);" },
    { name: 'trim with an argument', code: "'a'.trim(1).startsWith('x');" },
    { name: 'an optional trim member', code: "'a'?.trim().startsWith('x');" },
    { name: 'an optional trim call', code: "'a'.trim?.().startsWith('x');" },
    {
      name: 'a trim that is not a method call',
      code: "trim().startsWith('x');",
    },
    {
      name: 'a different method before startsWith',
      code: "'a'.slice().startsWith('x');",
    },
    {
      name: 'a trimStart is already one-sided',
      code: "'a'.trimStart().startsWith('x');",
    },
    {
      name: 'a different method after trim',
      code: "'a'.trim().includes('x');",
    },
    { name: 'a startsWith without trim', code: "'a'.startsWith('x');" },
    {
      name: 'an optional startsWith call',
      code: "'a'.trim().startsWith?.('x');",
    },
    {
      name: 'an optional startsWith member',
      code: "'a'.trim()?.startsWith('x');",
    },
    { name: 'a dynamic method name', code: "'a'.trim()[m]('x');" },
    { name: 'a bare function call', code: "startsWith('x');" },
    {
      name: 'a computed key is not a call',
      code: "const o = { ['trim']: 1 }; o.trim;",
    },
    {
      name: 'a user-defined trim on a class instance',
      code: "class Box { trim() { return this; } startsWith(s: string) { return s; } }\nconst box = new Box();\nbox.trim().startsWith('x');",
    },
    {
      name: 'a shadowed String',
      code: "function String(x) { return { trim() { return { startsWith() {} }; } }; }\nString(1).trim().startsWith('x');",
    },
  ],
  invalid: [
    {
      name: 'a receiver reached through a static array call',
      code: "Object.keys(x).join(',').trim().startsWith('x');",
      errors: error,
    },
    ...PROVEN.map(([name, receiver]) => ({
      name: `startsWith after trim on ${name}`,
      code: `${receiver}.trim().startsWith('x');`,
      errors: error,
    })),
    ...provenReceivers(startsWith, "'abc'", 'string').map((c) => ({
      ...c,
      errors: error,
    })),
    {
      name: 'startsWith names trimStart in the message data',
      code: "'a'.trim().startsWith('x');",
      errors: [
        {
          messageId: 'unnecessaryTrim' as const,
          data: { method: 'startsWith', replacement: 'trimStart' },
        },
      ],
    },
    {
      name: 'endsWith names trimEnd in the message data',
      code: "'a'.trim().endsWith('x');",
      errors: [
        {
          messageId: 'unnecessaryTrim' as const,
          data: { method: 'endsWith', replacement: 'trimEnd' },
        },
      ],
    },
    {
      name: 'an empty search',
      code: "'a'.trim().startsWith('');",
      errors: error,
    },
    {
      name: 'a start search with leading whitespace only',
      code: "'a'.trim().startsWith(' x');",
      errors: error,
    },
    {
      name: 'an end search with trailing whitespace only',
      code: "'a'.trim().endsWith('x ');",
      errors: error,
    },
    {
      name: 'a template-literal search',
      code: "'a'.trim().startsWith(`x`);",
      errors: error,
    },
    {
      name: 'string subscripts spell the same calls',
      code: "'a'['trim']()['startsWith']('x');",
      errors: error,
    },
    {
      name: 'a template-literal subscript',
      code: "'a'[`trim`]().endsWith('x');",
      errors: error,
    },
    {
      name: 'a comment between the calls',
      code: "'a'.trim() /* both sides */ .startsWith('x');",
      errors: error,
    },
    {
      name: 'a parenthesised and asserted trim call',
      code: "(('a'.trim()) as string).startsWith('x');",
      errors: error,
    },
    {
      name: 'a satisfies wrapper around the trim call',
      code: "('a'.trim() satisfies string).endsWith('x');",
      errors: error,
    },
    {
      name: 'the result is used in a condition',
      code: "if ('a'.trim().startsWith('x')) { f(); }",
      errors: error,
    },
    {
      name: 'the report points at trim',
      code: "'a'.trim().startsWith('x');",
      errors: [
        {
          messageId: 'unnecessaryTrim' as const,
          line: 1,
          column: 5,
          endColumn: 9,
        },
      ],
    },
  ],
});
