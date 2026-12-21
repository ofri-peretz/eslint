/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * `specs/` directories and `*_spec.js` files are tests (Jasmine, RSpec-style
 * layouts) and are skipped by `ignoreInTests` like `*.spec.*` and `*.test.*`.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noMissingNullChecks } from '../../rules/reliability/no-missing-null-checks';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run(
  'no-missing-null-checks — spec directories',
  noMissingNullChecks,
  {
    valid: [
      {
        name: 'a top-level specs directory',
        code: 'let obj; obj.property;',
        filename: 'specs/utils.js',
      },
      {
        name: 'a nested specs directory',
        code: 'let obj; obj.property;',
        filename: 'src/specs/utils.js',
      },
      {
        name: 'an underscore _spec file',
        code: 'let obj; obj.property;',
        filename: 'utils_spec.js',
      },
      {
        name: 'an underscore _spec module file',
        code: 'let obj; obj.property;',
        filename: 'lib/utils_spec.mjs',
      },
    ],
    invalid: [
      {
        name: 'a plain source file still reports',
        code: 'let obj; obj.property;',
        filename: 'src/utils.ts',
        errors: [{ messageId: 'missingNullCheck' }],
      },
      {
        name: 'a directory that merely contains "specs" in its name still reports',
        code: 'let obj; obj.property;',
        filename: 'src/product-specs-view/utils.ts',
        errors: [{ messageId: 'missingNullCheck' }],
      },
      {
        name: 'the option can switch the skip off',
        code: 'let obj; obj.property;',
        filename: 'specs/utils.js',
        options: [{ ignoreInTests: false }],
        errors: [{ messageId: 'missingNullCheck' }],
      },
    ],
  },
);
