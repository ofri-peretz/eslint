/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import path from 'node:path';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { requireReadonlyProps } from '../../rules/react/require-readonly-props';

// The first case builds the TypeScript program.
const TIMEOUT = 120_000;
RuleTester.afterAll = afterAll;
RuleTester.it = (text, run) => it(text, run, TIMEOUT);
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      ecmaFeatures: { jsx: true },
      tsconfigRootDir: path.resolve(__dirname, '../../..'),
      projectService: {
        allowDefaultProject: ['src/*.tsx'],
        defaultProject: 'tsconfig.json',
      },
    },
  },
});
const filename = 'src/case.tsx';

const untyped = new RuleTester({
  languageOptions: { parser, parserOptions: { ecmaFeatures: { jsx: true } } },
});
const P = 'type P = { a: string };\n';

ruleTester.run('require-readonly-props', requireReadonlyProps, {
  valid: [
    {
      name: 'accepts Readonly<Props>',
      filename,
      code: `${P}function C(p: Readonly<P>) { return <b />; }`,
    },
    {
      name: 'accepts Readonly<T> over a type parameter',
      filename,
      code: 'function C<T extends { a: string }>(p: Readonly<T>) { return <b />; }',
    },
    {
      name: 'accepts members declared readonly',
      filename,
      code: 'function C(p: { readonly a: string }) { return <b />; }',
    },
    {
      name: 'accepts a mapped type that adds readonly',
      filename,
      code: `${P}type F<T> = { readonly [K in keyof T]: T[K] };\nfunction C(p: F<P>) { return <b />; }`,
    },
    {
      name: 'accepts a Pick of readonly members',
      filename,
      code: 'type Q = Pick<{ readonly a: string; b: number }, "a">;\nfunction C(p: Q) { return <b />; }',
    },
    {
      name: 'accepts a getter without a setter',
      filename,
      code: 'declare class Q { get a(): string }\nfunction C(p: Q) { return <b />; }',
    },
    {
      name: 'accepts an enum object, whose members cannot be assigned',
      filename,
      code: 'enum E { A, B }\nfunction C(p: typeof E) { return <b />; }',
    },
    {
      name: 'accepts a readonly member of a generic interface',
      filename,
      code: 'interface Box<T> { readonly a: T }\nfunction C(p: Box<string>) { return <b />; }',
    },
    {
      name: 'accepts empty props',
      filename,
      code: 'function C(p: {}) { return <b />; }',
    },
    {
      name: 'accepts a primitive parameter',
      filename,
      code: 'function C(p: string) { return <b />; }',
    },
    {
      name: 'accepts an intersection, as the original does',
      filename,
      code: `${P}function C(p: P & { b?: number }) { return <b />; }`,
    },
    {
      name: 'ignores a parameter without a type annotation',
      filename,
      code: 'function C(p) { return <b />; }',
    },
    {
      name: 'ignores a parameter with a default value',
      filename,
      code: 'function C(p = { a: 1 }) { return <b />; }',
    },
    {
      name: 'ignores a component without props',
      filename,
      code: 'function C() { return <b />; }',
    },
    {
      name: 'ignores two parameters',
      filename,
      code: `${P}function C(p: P, q: P) { return <b />; }`,
    },
    {
      name: 'ignores a lowercase function',
      filename,
      code: `${P}function render(p: P) { return <b />; }`,
    },
    {
      name: 'ignores an anonymous default export',
      filename,
      code: `${P}export default function (p: P) { return <b />; }`,
    },
    {
      name: 'ignores an arrow component, as the original does',
      filename,
      code: `${P}const C = (p: P) => <b />;`,
    },
    {
      name: 'ignores a function that returns no JSX',
      filename,
      code: `${P}function C(p: P) { return p.a; }`,
    },
    {
      name: 'ignores a bare return',
      filename,
      code: `${P}function C(p: P) { return; }`,
    },
    {
      name: 'ignores JSX returned by a nested function',
      filename,
      code: `${P}function C(p: P) { const r = () => { return <b />; }; return r; }`,
    },
    {
      name: 'ignores a returned name that is not declared',
      filename,
      code: `${P}function C(p: P) { return Nope; }`,
    },
    {
      name: 'ignores a returned variable written twice',
      filename,
      code: `${P}function C(p: P) { let v: any = <b />; v = 1; return v; }`,
    },
  ],
  invalid: [
    {
      name: 'reports a mutable props type',
      filename,
      code: `${P}function C(p: P) { return <b />; }`,
      errors: [
        {
          messageId: 'mutableProps' as const,
          suggestions: [
            {
              messageId: 'wrapReadonly' as const,
              output: `${P}function C(p: Readonly<P>) { return <b />; }`,
            },
          ],
        },
      ],
    },
    {
      name: 'reports destructured mutable props',
      filename,
      code: `${P}function C({ a }: P) { return <b />; }`,
      errors: [
        {
          messageId: 'mutableProps' as const,
          suggestions: [
            {
              messageId: 'wrapReadonly' as const,
              output: `${P}function C({ a }: Readonly<P>) { return <b />; }`,
            },
          ],
        },
      ],
    },
    {
      name: 'reports when only some members are readonly',
      filename,
      code: 'function C(p: { readonly a: string; b: string }) { return <b />; }',
      errors: [
        {
          messageId: 'mutableProps' as const,
          suggestions: [
            {
              messageId: 'wrapReadonly' as const,
              output:
                'function C(p: Readonly<{ readonly a: string; b: string }>) { return <b />; }',
            },
          ],
        },
      ],
    },
    {
      name: 'reports a mapped type that removes readonly',
      filename,
      code: 'type M<T> = { -readonly [K in keyof T]: T[K] };\nfunction C(p: M<{ readonly a: string }>) { return <b />; }',
      errors: [
        {
          messageId: 'mutableProps' as const,
          suggestions: [
            {
              messageId: 'wrapReadonly' as const,
              output:
                'type M<T> = { -readonly [K in keyof T]: T[K] };\nfunction C(p: Readonly<M<{ readonly a: string }>>) { return <b />; }',
            },
          ],
        },
      ],
    },
    {
      name: 'reports a Record, whose members have no declaration',
      filename,
      code: 'function C(p: Record<"a", string>) { return <b />; }',
      errors: [
        {
          messageId: 'mutableProps' as const,
          suggestions: [
            {
              messageId: 'wrapReadonly' as const,
              output:
                'function C(p: Readonly<Record<"a", string>>) { return <b />; }',
            },
          ],
        },
      ],
    },
    {
      name: 'reports a property with both a getter and a setter',
      filename,
      code: 'declare class Q { get a(): string; set a(v: string) }\nfunction C(p: Q) { return <b />; }',
      errors: [
        {
          messageId: 'mutableProps' as const,
          suggestions: [
            {
              messageId: 'wrapReadonly' as const,
              output:
                'declare class Q { get a(): string; set a(v: string) }\nfunction C(p: Readonly<Q>) { return <b />; }',
            },
          ],
        },
      ],
    },
    {
      name: 'reports when the JSX is returned through a variable',
      filename,
      code: `${P}function C(p: P) { const v = <></>; return v; }`,
      errors: [
        {
          messageId: 'mutableProps' as const,
          suggestions: [
            {
              messageId: 'wrapReadonly' as const,
              output: `${P}function C(p: Readonly<P>) { const v = <></>; return v; }`,
            },
          ],
        },
      ],
    },
  ],
});

untyped.run(
  'require-readonly-props without type information',
  requireReadonlyProps,
  {
    valid: [
      {
        name: 'stays silent when types are not available',
        code: 'function C(p: { a: string }) { return <b />; }',
      },
    ],
    invalid: [],
  },
);
