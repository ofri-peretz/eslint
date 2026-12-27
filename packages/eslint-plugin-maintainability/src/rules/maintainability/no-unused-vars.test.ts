/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, expect, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { Linter } from 'eslint';
import { noUnusedVars } from './no-unused-vars';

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

const variable = (name: string) => ({
  messageId: 'unusedVariable' as const,
  data: { name },
});
const fn = (name: string) => ({
  messageId: 'unusedFunction' as const,
  data: { name },
});

ruleTester.run('no-unused-vars', noUnusedVars, {
  valid: [
    { name: 'allows an unread module-level constant', code: 'const a = 1;' },
    { name: 'allows an unused module-level function', code: 'function f() {}' },
    {
      name: 'allows a top-level var in a block because it is module scoped',
      code: 'if (x) { var a = 1; }',
    },
    {
      name: 'allows an unread parameter because another rule covers it',
      code: 'function f(a) {}',
    },
    {
      name: 'allows a local that is returned',
      code: 'function f() { const a = 1; return a; }',
    },
    {
      name: 'allows a property pulled out to omit it from a rest object',
      code: 'function f() { const { a, ...rest } = o; return rest; }',
    },
    {
      name: 'allows an unread local prefixed with an underscore',
      code: 'function f() { const _a = 1; }',
    },
    {
      name: 'allows a postfix increment whose value is returned',
      code: 'function f() { let n = 0; return n++; }',
    },
    {
      name: 'allows the own name of a named function expression',
      code: 'function f() { const x = function named() {}; return x; }',
    },
    {
      name: 'allows an unused local class',
      code: 'function f() { class C {} }',
    },
    {
      name: 'allows a variable used as a JSX element name',
      code: 'function f() { const C = x; return <C />; }',
      filename: 'a.tsx',
    },
    {
      name: 'allows a variable referenced by typeof in a type',
      code: 'function f() { const a = 1; type T = typeof a; const b: T = 1; return b; }',
    },
  ],
  invalid: [
    {
      name: 'reports a var in a top-level static block',
      code: 'class C { static { var a = 1; } }',
      errors: [variable('a')],
    },
    {
      name: 'reports an unread local constant',
      code: 'function f() { const a = 1; }',
      errors: [variable('a')],
    },
    {
      name: 'reports an unread let in a bare block',
      code: '{ let a = 1; }',
      errors: [variable('a')],
    },
    {
      name: 'reports an unread constant in an if block',
      code: 'if (x) { const a = 1; }',
      errors: [variable('a')],
    },
    {
      name: 'reports an unused function declared in a block',
      code: '{ function g() {} }',
      errors: [fn('g')],
    },
    {
      name: 'reports a function whose only caller is itself',
      code: 'function f() { function g() { g(); } }',
      errors: [fn('g')],
    },
    {
      name: 'reports a local that is assigned but never read',
      code: 'function f() { let a; a = 1; }',
      errors: [variable('a')],
    },
    {
      name: 'reports a counter that is only updated',
      code: 'function f() { let n = 0; n++; n += 1; }',
      errors: [variable('n')],
    },
    {
      name: 'reports an unread array pattern binding',
      code: 'function f() { const [a] = x; }',
      errors: [variable('a')],
    },
    {
      name: 'reports an unread object pattern binding in an arrow function',
      code: 'const f = () => { const { a } = o; };',
      errors: [variable('a')],
    },
  ],
});

it('leaves a variable another rule marked as used', () => {
  const messages = new Linter().verify('{ const a = 1; }', {
    plugins: {
      t: {
        rules: {
          'no-unused-vars': noUnusedVars as never,
          'use-a': {
            create: (context) => ({
              Literal: (node) =>
                context.sourceCode.markVariableAsUsed('a', node),
            }),
          },
        },
      },
    },
    rules: { 't/use-a': 'error', 't/no-unused-vars': 'error' },
  });
  expect(messages).toEqual([]);
});
