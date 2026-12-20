/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { maxNestedCalls } from '../../rules/maintainability/max-nested-calls';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('max-nested-calls', maxNestedCalls, {
  valid: [
    { name: 'three deep is the default limit', code: 'a(b(c()));' },
    { name: 'a chain is not nesting', code: 'a().b().c().d();' },
    { name: 'a callee call is not an argument', code: 'a()()()();' },
    {
      name: 'a function boundary resets the count',
      code: 'a(b(() => c(d(e()))));',
      options: [{ max: 3 }],
    },
    {
      name: 'a class boundary resets the count',
      code: 'a(b(class { m = c(d()); }));',
      options: [{ max: 2 }],
    },
    {
      name: 'JSX boundary resets the count',
      code: 'a(b(<div>{c(d())}</div>));',
      options: [{ max: 2 }],
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    },
  ],
  invalid: [
    {
      name: 'four deep',
      code: 'a(b(c(d())));',
      errors: [
        { messageId: 'tooDeep', data: { depth: '4', max: '3' }, column: 7 },
      ],
    },
    {
      name: 'new expressions count',
      code: 'a(new B(c(d())));',
      options: [{ max: 3 }],
      errors: [{ messageId: 'tooDeep', column: 11 }],
    },
    {
      name: 'max 1',
      code: 'a(b());',
      options: [{ max: 1 }],
      errors: [{ messageId: 'tooDeep' }],
    },
    {
      name: 'every too-deep call reports',
      code: 'a(b(c(d(e()))));',
      errors: [{ messageId: 'tooDeep' }, { messageId: 'tooDeep' }],
    },
  ],
});
