import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, expect, it } from 'vitest';
import { Linter } from 'eslint';
import parser from '@typescript-eslint/parser';
import { className } from '../../rules/conventions/class-name';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('class-name', className, {
  valid: [
    { name: 'accepts: class Foo {}', code: 'class Foo {}' },
    { name: 'accepts: class FooBar2 {}', code: 'class FooBar2 {}' },
    { name: 'accepts: class URL {}', code: 'class URL {}' },
    { name: 'accepts: const A = class {}', code: 'const A = class {}' },
    {
      name: 'accepts: const A = class Named {}',
      code: 'const A = class Named {}',
    },
    {
      name: 'accepts: export default class {}',
      code: 'export default class {}',
    },
    { name: 'accepts: interface Foo {}', code: 'interface Foo {}' },
    {
      name: 'accepts: class foo_bar {}',
      code: 'class foo_bar {}',
      options: [{ format: '^[a-z_]+$' }],
    },
  ],
  invalid: [
    {
      name: 'reports: class foo {}',
      code: 'class foo {}',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: class Foo_Bar {}',
      code: 'class Foo_Bar {}',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: class _Foo {}',
      code: 'class _Foo {}',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: const A = class bad {}',
      code: 'const A = class bad {}',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: interface foo {}',
      code: 'interface foo {}',
      errors: [{ messageId: 'badName' }],
    },
    {
      name: 'reports: class Foo {}',
      code: 'class Foo {}',
      options: [{ format: '^I[A-Z]' }],
      errors: [{ messageId: 'badName' }],
    },
  ],
});

describe('class-name invalid format', () => {
  it('throws a clear error for an invalid regex', () => {
    const linter = new Linter();
    expect(() =>
      linter.verify('class Foo {}', [
        {
          plugins: { c: { rules: { 'class-name': className } } },
          rules: { 'c/class-name': ['error', { format: '(' }] },
        },
      ]),
    ).toThrow(/invalid "format" regex/);
  });
});
