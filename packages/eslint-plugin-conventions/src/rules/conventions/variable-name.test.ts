import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, expect, it } from 'vitest';
import { Linter } from 'eslint';
import parser from '@typescript-eslint/parser';
import { variableName } from './variable-name';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('variable-name', variableName, {
  valid: [
    { name: 'accepts: array hole', code: 'function f([, ab]) { return ab; }' },
    {
      name: 'accepts: parameter property is not a plain binding',
      code: 'class A { constructor(private a_b: number) {} }',
    },
    {
      name: 'accepts: function f() { const fooBar = 1; }',
      code: 'function f() { const fooBar = 1; }',
    },
    {
      name: 'accepts: function f() { const FOO = 1; }',
      code: 'function f() { const FOO = 1; }',
    },
    {
      name: 'accepts: function f() { let _x, $y; }',
      code: 'function f() { let _x, $y; }',
    },
    {
      name: 'accepts: module-level const foo_bar = 1',
      code: 'const foo_bar = 1',
    },
    { name: 'accepts: function f(fooBar) {}', code: 'function f(fooBar) {}' },
    {
      name: 'accepts: const f = (a, b = 1, ...rest) => a',
      code: 'const f = (a, b = 1, ...rest) => a',
    },
    {
      name: 'accepts: function f({ a, b: [c] }) {}',
      code: 'function f({ a, b: [c] }) {}',
    },
    {
      name: 'accepts: function f(this: Foo) {}',
      code: 'function f(this: Foo) {}',
    },
    {
      name: 'accepts: nested function leaves the scope again',
      code: 'function f() { function g() {} } const top_level = 1;',
    },
    {
      name: 'accepts: foo_bar under a snake_case format',
      code: 'function f() { const foo_bar = 1; }',
      options: [{ format: '^[a-z_]+$' }],
    },
  ],
  invalid: [
    {
      name: 'reports: function f() { const foo_bar = 1; }',
      code: 'function f() { const foo_bar = 1; }',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: function f(foo_bar) {}',
      code: 'function f(foo_bar) {}',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: const f = (foo_bar) => 1',
      code: 'const f = (foo_bar) => 1',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: const f = function (a_b) {}',
      code: 'const f = function (a_b) {}',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: function f(a_b = 1) {}',
      code: 'function f(a_b = 1) {}',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: function f(...a_b) {}',
      code: 'function f(...a_b) {}',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: function f({ a_b, c: d_e }) {}',
      code: 'function f({ a_b, c: d_e }) {}',
      errors: [{ messageId: 'badName' }, { messageId: 'badName' }],
    },
    {
      name: 'reports: function f([a_b]) {}',
      code: 'function f([a_b]) {}',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: function f({ ...a_b }) {}',
      code: 'function f({ ...a_b }) {}',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: function f() { const { a_b } = o; }',
      code: 'function f() { const { a_b } = o; }',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: foo under ^[A-Z]',
      code: 'function f() { const foo = 1; }',
      options: [{ format: '^[A-Z]' }],
      errors: [{ messageId: 'badName' }],
    },
  ],
});

describe('variable-name invalid option', () => {
  it('throws a clear error', () => {
    const linter = new Linter();
    expect(() =>
      linter.verify('function f() { const a = 1; }', [
        {
          plugins: { c: { rules: { 'variable-name': variableName } } },
          rules: { 'c/variable-name': ['error', { format: '(' }] },
        },
      ]),
    ).toThrow(/invalid "format" regex/);
  });
});
