import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { boolParamDefault } from './bool-param-default';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('bool-param-default', boolParamDefault, {
  valid: [
    {
      name: 'accepts: function f(a?: boolean | string) {}',
      code: 'function f(a?: boolean | string) {}',
    },
    {
      name: 'accepts: function f(a?: undefined) {}',
      code: 'function f(a?: undefined) {}',
    },
    {
      name: 'accepts: function f(a: boolean = false) {}',
      code: 'function f(a: boolean = false) {}',
    },
    {
      name: 'accepts: function f(a: boolean) {}',
      code: 'function f(a: boolean) {}',
    },
    {
      name: 'accepts: function f(a?: string) {}',
      code: 'function f(a?: string) {}',
    },
    { name: 'accepts: function f(a?) {}', code: 'function f(a?) {}' },
    {
      name: 'accepts: function f({ a }: { a?: boolean }) {}',
      code: 'function f({ a }: { a?: boolean }) {}',
    },
    {
      name: 'accepts: declaration without a body',
      code: 'declare function f(a?: boolean): void;',
    },
    {
      name: 'accepts: overload signature',
      code: 'declare function f(a?: boolean): void;',
    },
  ],
  invalid: [
    {
      name: 'reports: function f(a?: boolean | undefined) {}',
      code: 'function f(a?: boolean | undefined) {}',
      errors: [{ messageId: 'needsDefault' }],
    },
    {
      name: 'reports: function f(a?: boolean) {}',
      code: 'function f(a?: boolean) {}',
      errors: [{ messageId: 'needsDefault' }],
    },
    {
      name: 'reports: const f = (a?: boolean) => 1',
      code: 'const f = (a?: boolean) => 1',
      errors: [{ messageId: 'needsDefault' }],
    },
    {
      name: 'reports: const f = function (a?: boolean) {}',
      code: 'const f = function (a?: boolean) {}',
      errors: [{ messageId: 'needsDefault' }],
    },
    {
      name: 'reports: class method',
      code: 'class A { m(a?: boolean) {} }',
      errors: [{ messageId: 'needsDefault' }],
    },
    {
      name: 'reports: two optional booleans',
      code: 'function f(a?: boolean, b?: boolean) {}',
      errors: [{ messageId: 'needsDefault' }, { messageId: 'needsDefault' }],
    },
  ],
});
