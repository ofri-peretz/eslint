/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noRedundantTypeAlias } from './no-redundant-type-alias';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

const one = [{ messageId: 'redundantTypeAlias' as const }];

ruleTester.run('no-redundant-type-alias', noRedundantTypeAlias, {
  valid: [
    ...[
      'type Shape = { a: string };',
      'type Union = string | number;',
      'type List = string[];',
      'type Lit = "a";',
      'type Fn = () => void;',
      'type Tuple = [string, number];',
      'type Mapped = Partial<Base>;',
      'type Keys = keyof Base;',
      'interface Base { a: string }\ntype Alias = Base;',
      'class Klass {}\ntype Alias = Klass;',
      'enum Color { Red }\ntype Alias = Color;',
      "import type { Imported } from './x';\ntype Alias = Imported;",
      'type Generic<T> = T;',
      'type Base<T> = { v: T };\ntype Alias = Base<string>;',
      'type Alias = Undeclared;',
      'type Alias = ns.Name;',
      'type A = { a: 1 };\ntype B = A | null;',
      'declare namespace N { type Inner = { a: 1 }; }\ntype Alias = N.Inner;',
    ].map((code) => ({ name: code, code })),
    {
      name: 'an alias of an object shape adds a name to something unnamed',
      code: 'type Shape = { a: string };',
    },
    {
      name: 'an alias of a union is a new type, not a rename',
      code: 'type Id = string | number;',
    },
    {
      name: 'a generic alias parameterises, so it is not a rename',
      code: 'type Box<T> = T;',
    },
    {
      name: 'a reference shadowed by an interface in an inner scope',
      code: 'type A = { a: 1 };\ndeclare namespace N { interface A { b: 2 } type B = A; }',
    },
  ],
  invalid: [
    ...[
      'string',
      'number',
      'boolean',
      'bigint',
      'symbol',
      'any',
      'unknown',
      'never',
      'void',
      'null',
      'undefined',
    ].map((keyword) => ({
      name: `an alias of ${keyword}`,
      code: `type Renamed = ${keyword};`,
      errors: one,
    })),
    {
      name: 'an alias of another alias',
      code: 'type A = { a: 1 };\ntype B = A;',
      errors: one,
    },
    {
      name: 'an alias declared after the one that uses it',
      code: 'type B = A;\ntype A = { a: 1 };',
      errors: one,
    },
    {
      name: 'an alias of an alias that is itself a keyword rename',
      code: 'type A = string;\ntype B = A;',
      errors: [...one, ...one],
    },
    {
      name: 'an alias inside a namespace',
      code: 'declare namespace N { type A = { a: 1 }; type B = A; }',
      errors: one,
    },
    {
      name: 'an exported alias',
      code: 'export type UserId = string;',
      errors: one,
    },
  ],
});
