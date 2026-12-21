/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noFutureReservedWord } from './no-future-reserved-word';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'script' },
});

ruleTester.run('no-future-reserved-word', noFutureReservedWord, {
  valid: [
    {
      name: 'an enum member named like a reserved word is a property name',
      code: 'declare enum ScopeType { class = "class", for = "for" }',
    },
    {
      name: 'ordinary names',
      code: 'var foo = 1; function bar(baz) { return baz; }',
    },
    {
      name: 'a reserved word as a property name is not a binding',
      code: 'var o = { package: 1, static: 2 }; o.private = o.public;',
    },
    {
      name: 'a reserved word as a method name is not a binding',
      code: 'class A { static() {} public() {} }',
    },
    {
      name: 'a name that contains a reserved word',
      code: 'var packageName, letter, publicKey, awaiting;',
    },
    {
      name: 'a reserved word as a destructured key is not a binding',
      code: 'var { package: pkg } = obj;',
    },
    {
      name: 'a reserved word used as a global reference is not a declaration',
      code: 'foo(interface_);',
    },
    {
      name: 'a type member named with a reserved word',
      code: 'type T = { package: string; public: number };',
    },
  ],
  invalid: [
    {
      name: 'var named package',
      code: 'var package = 1;',
      errors: [{ messageId: 'reservedWord', data: { name: 'package' } }],
    },
    {
      name: 'parameter named interface',
      code: 'function f(interface) {}',
      errors: [{ messageId: 'reservedWord', data: { name: 'interface' } }],
    },
    {
      name: 'function named public',
      code: 'function public() {}',
      errors: [{ messageId: 'reservedWord', data: { name: 'public' } }],
    },
    {
      name: 'let used as a variable name in sloppy mode',
      code: 'var let = 1;',
      errors: [{ messageId: 'reservedWord', data: { name: 'let' } }],
    },
    {
      name: 'catch parameter named static',
      code: 'try {} catch (static) {}',
      errors: [{ messageId: 'reservedWord', data: { name: 'static' } }],
    },
    {
      name: 'several declarations in nested scopes',
      code: 'var private; function f() { var protected, implements; }',
      errors: [
        { messageId: 'reservedWord', data: { name: 'private' } },
        { messageId: 'reservedWord', data: { name: 'protected' } },
        { messageId: 'reservedWord', data: { name: 'implements' } },
      ],
    },
    {
      name: 'yield as a variable name outside a generator',
      code: 'var yield = 1;',
      errors: [{ messageId: 'reservedWord', data: { name: 'yield' } }],
    },
    {
      name: 'await as a variable name in a script',
      code: 'var await = 1;',
      errors: [{ messageId: 'reservedWord', data: { name: 'await' } }],
    },
  ],
});
