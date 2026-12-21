import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, expect, it } from 'vitest';
import { Linter } from 'eslint';
import parser from '@typescript-eslint/parser';
import { functionName } from './function-name';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('function-name', functionName, {
  valid: [
    {
      name: 'accepts: a computed key with no static name, whatever the format',
      code: '({ [foo]() {} })',
      options: [{ format: '^x' }],
    },
    {
      name: 'accepts: an anonymous default export, whatever the format',
      code: 'export default function () {}',
      options: [{ format: '^x' }],
    },
    {
      name: 'accepts: a constructor, whatever the format',
      code: 'class A { constructor() {} }',
      options: [{ format: '^x' }],
    },
    {
      name: 'accepts: let a; and a class field with no value',
      code: 'let a; class B { c; }',
    },
    { name: 'accepts: function fooBar() {}', code: 'function fooBar() {}' },
    { name: 'accepts: function _x() {}', code: 'function _x() {}' },
    {
      name: 'accepts: export default function () {}',
      code: 'export default function () {}',
    },
    { name: 'accepts: const x = 1', code: 'const x = 1' },
    { name: 'accepts: const foo = () => 1', code: 'const foo = () => 1' },
    { name: 'accepts: const Foo = class {}', code: 'const Foo = class {}' },
    {
      name: 'accepts: class A { constructor() {} }',
      code: 'class A { constructor() {} }',
    },
    { name: 'accepts: class A { run() {} }', code: 'class A { run() {} }' },
    {
      name: 'accepts: class A { [Bad_Name]() {} }',
      code: 'class A { [Bad_Name]() {} }',
    },
    {
      name: 'accepts: class A { Bad_Name = 1 }',
      code: 'class A { Bad_Name = 1 }',
    },
    {
      name: 'accepts: class A { [x] = () => 1 }',
      code: 'class A { [x] = () => 1 }',
    },
    { name: 'accepts: ({ run() {} })', code: '({ run() {} })' },
    { name: 'accepts: ({ Bad_Name: 1 })', code: '({ Bad_Name: 1 })' },
    { name: 'accepts: ({ [Bad_Name]() {} })', code: '({ [Bad_Name]() {} })' },
    { name: 'accepts: ({ "bad-name"() {} })', code: '({ "bad-name"() {} })' },
    { name: 'accepts: const { a_b } = o', code: 'const { a_b } = o' },
    {
      name: 'accepts: function Foo() {} under a PascalCase format',
      code: 'function Foo() {}',
      options: [{ format: '^[A-Z]' }],
    },
  ],
  invalid: [
    {
      name: "reports: computed string key ['Run']",
      code: "({ ['Run']: () => 1 }); class K { ['Go']() {} ['Stop'] = () => 1 }",
      errors: [
        { messageId: 'badName' },
        { messageId: 'badName' },
        { messageId: 'badName' },
      ],
    },
    {
      name: 'reports: function Foo() {}',
      code: 'function Foo() {}',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: function foo_bar() {}',
      code: 'function foo_bar() {}',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: const Foo = () => 1',
      code: 'const Foo = () => 1',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: const foo_bar = function () {}',
      code: 'const foo_bar = function () {}',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: class A { Run() {} }',
      code: 'class A { Run() {} }',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: class A { Run = () => 1 }',
      code: 'class A { Run = () => 1 }',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: class A { get Value() { return 1; } }',
      code: 'class A { get Value() { return 1; } }',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: ({ Run() {} })',
      code: '({ Run() {} })',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: ({ Run: () => 1 })',
      code: '({ Run: () => 1 })',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: function foo() {} under ^[A-Z]',
      code: 'function foo() {}',
      options: [{ format: '^[A-Z]' }],
      errors: [{ messageId: 'badName' }],
    },
  ],
});

describe('function-name invalid option', () => {
  it('throws a clear error', () => {
    const linter = new Linter();
    expect(() =>
      linter.verify('function f() {}', [
        {
          plugins: { c: { rules: { 'function-name': functionName } } },
          rules: { 'c/function-name': ['error', { format: '(' }] },
        },
      ]),
    ).toThrow(/invalid "format" regex/);
  });
});
