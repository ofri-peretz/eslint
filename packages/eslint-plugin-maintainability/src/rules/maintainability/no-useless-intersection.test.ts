/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import * as path from 'node:path';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUselessIntersection } from './no-useless-intersection';

RuleTester.afterAll = afterAll;
RuleTester.describe = describe;
// The first case builds a TypeScript program.
RuleTester.it = (title, run) => it(title, run, 120_000);
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      projectService: { allowDefaultProject: ['*.ts*'] },
      tsconfigRootDir: path.resolve(__dirname, '../../../'),
    },
  },
});

ruleTester.run('no-useless-intersection', noUselessIntersection, {
  valid: [
    {
      name: 'allows an intersection of two object types',
      code: 'type A = { a: 1 } & { b: 2 };',
    },
    {
      name: 'allows the string and empty object branding idiom',
      code: 'type A = string & {};',
    },
    {
      name: 'allows an intersection with a non-empty interface',
      code: 'interface I { a: 1 } type A = I & { b: 2 };',
    },
    {
      name: 'allows an empty interface intersected with a generic type',
      code: 'interface E {} type G<T> = E & Array<T>;',
    },
  ],
  invalid: [
    {
      name: 'reports: an alias of null',
      code: 'type N = null; type A = N & { a: 1 };',
      errors: [{ messageId: 'uselessIntersection' }],
    },
    {
      name: 'reports an intersection with any',
      code: 'type A = string & any;',
      errors: [{ messageId: 'uselessIntersection' }],
    },
    {
      name: 'reports an intersection with never',
      code: 'type A = string & never;',
      errors: [{ messageId: 'uselessIntersection' }],
    },
    {
      name: 'reports an intersection with null',
      code: 'type A = string & null;',
      errors: [{ messageId: 'uselessIntersection' }],
    },
    {
      name: 'reports an empty interface intersected with an object type',
      code: 'interface E {} type A = E & { a: 1 };',
      errors: [{ messageId: 'uselessIntersection' }],
    },
  ],
});

new RuleTester({ languageOptions: { parser } }).run(
  'no-useless-intersection without type information',
  noUselessIntersection,
  {
    valid: [
      {
        name: 'allows an empty interface intersection without type information',
        code: 'interface E {} type A = E & { a: 1 };',
      },
    ],
    invalid: [
      {
        name: 'reports an intersection with undefined without type information',
        code: 'type A = string & undefined;',
        errors: [{ messageId: 'uselessIntersection' }],
      },
    ],
  },
);
