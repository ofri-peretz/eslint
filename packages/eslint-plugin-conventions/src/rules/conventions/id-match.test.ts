import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, expect, it } from 'vitest';
import { Linter } from 'eslint';
import parser from '@typescript-eslint/parser';
import { idMatch } from './id-match';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('id-match', idMatch, {
  valid: [
    {
      name: 'accepts: computed keys with no static name, whatever the format',
      code: 'const xo = { [foo]: 1 }; xo[bar] = 2;',
      options: [{ format: '^x', properties: true }],
    },
    { name: 'accepts: const fooBar = 1', code: 'const fooBar = 1' },
    { name: 'accepts: function f($a) {}', code: 'function f($a) {}' },
    { name: 'accepts: import { a } from "m"', code: 'import { a } from "m"' },
    { name: 'accepts: class Foo {}', code: 'class Foo {}' },
    {
      name: 'accepts: object key foo_bar without properties',
      code: 'const o = { foo_bar: 1 }; o.a_b = 1;',
    },
    {
      name: 'accepts: class members d_e without properties',
      code: 'class K { d_e() {} f_g = 1 }',
    },
    {
      name: 'accepts: properties on: plain keys',
      code: 'const o = { fooBar: 1 }; o.ab = 2; o[x_y] = 3; o.p = 4;',
      options: [{ properties: true }],
    },
    {
      name: 'accepts: properties on: shorthand and computed keys',
      code: 'const a = 1; const o = { a, [b_c]: 1 }; class K { [d_e]() {} [f_g] = 1 }',
      options: [{ properties: true }],
    },
    {
      name: 'accepts: properties on: non-assignment member',
      code: 'o.a_b.c = 1; x = y.z_w;',
      options: [{ properties: true }],
    },
    {
      name: 'accepts: foo_bar under a snake_case format',
      code: 'const foo_bar = 1',
      options: [{ format: '^[a-z_]+$' }],
    },
    {
      name: 'accepts: the global Identifier names',
      code: 'foo(); /* no declarations */',
    },
  ],
  invalid: [
    {
      name: "reports: properties on: computed string keys ['foo_bar']",
      code: "const o = { ['foo_bar']: 1 }; class K { ['d_e']() {} ['f_g'] = 1 }; o['x_y'] = 2;",
      options: [{ properties: true }],
      errors: [
        { messageId: 'badName' },
        { messageId: 'badName' },
        { messageId: 'badName' },
        { messageId: 'badName' },
      ],
    },
    {
      name: 'reports: const foo_bar = 1',
      code: 'const foo_bar = 1',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: function foo_bar() {}',
      code: 'function foo_bar() {}',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: function f(a_b) {}',
      code: 'function f(a_b) {}',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: import { a as b_c } from "m"',
      code: 'import { a as b_c } from "m"',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: class Foo_Bar {}',
      code: 'class Foo_Bar {}',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: try {} catch (e_x) {}',
      code: 'try {} catch (e_x) {}',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: const { a: b_c } = o',
      code: 'const { a: b_c } = o',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: o = { foo_bar: 1 } with properties',
      code: 'const o = { foo_bar: 1 }',
      options: [{ properties: true }],
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: o.foo_bar = 1 with properties',
      code: 'o.foo_bar = 1',
      options: [{ properties: true }],
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: class field and method with properties',
      code: 'class K { a_b = 1; c_d() {} }',
      options: [{ properties: true }],
      errors: [{ messageId: 'badName' }, { messageId: 'badName' }],
    },
    {
      name: 'reports: foo under ^[A-Z]',
      code: 'const foo = 1',
      options: [{ format: '^[A-Z]' }],
      errors: [{ messageId: 'badName' }],
    },
  ],
});

describe('id-match invalid option', () => {
  it('throws a clear error', () => {
    const linter = new Linter();
    expect(() =>
      linter.verify('const a = 1', [
        {
          plugins: { c: { rules: { 'id-match': idMatch } } },
          rules: { 'c/id-match': ['error', { format: '(' }] },
        },
      ]),
    ).toThrow(/invalid "format" regex/);
  });
});
