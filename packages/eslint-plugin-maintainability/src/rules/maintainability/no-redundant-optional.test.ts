/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noRedundantOptional } from './no-redundant-optional';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

/** The real parser plus a program whose only answer is the one compiler flag. */
const withCompilerOptions = (exactOptionalPropertyTypes: boolean) => ({
  parser: {
    parseForESLint: (code: string, options: object) => ({
      ...parser.parseForESLint(code, options),
      services: {
        program: {
          getCompilerOptions: () => ({ exactOptionalPropertyTypes }),
        },
        esTreeNodeToTSNodeMap: new Map(),
        tsNodeToESTreeNodeMap: new Map(),
      },
    }),
  },
});

ruleTester.run('no-redundant-optional', noRedundantOptional, {
  valid: [
    {
      name: 'silent under exactOptionalPropertyTypes',
      code: 'interface A { a?: string | undefined; }',
      languageOptions: withCompilerOptions(true),
    },
    {
      name: 'allows undefined on a required property',
      code: 'interface A { a: string | undefined; }',
    },
    {
      name: 'allows an optional property whose type omits undefined',
      code: 'interface A { a?: string; }',
    },
    {
      name: 'allows an optional property typed only as undefined',
      code: 'interface A { a?: undefined; }',
    },
    {
      name: 'allows an optional class field unioned with null',
      code: 'class C { a?: string | null; }',
    },
  ],
  invalid: [
    {
      name: 'reports with type information and the flag off',
      code: 'interface A { a?: string | undefined; }',
      languageOptions: withCompilerOptions(false),
      errors: [{ messageId: 'redundantUndefined' }],
    },
    {
      name: 'reports an interface property that is optional and unioned with undefined',
      code: 'interface A { a?: string | undefined; }',
      errors: [{ messageId: 'redundantUndefined' }],
    },
    {
      name: 'reports a class field with undefined listed first in its union',
      code: 'class C { a?: undefined | number; }',
      errors: [{ messageId: 'redundantUndefined' }],
    },
  ],
});
