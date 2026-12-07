/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noEmptyFile } from '../../rules/conventions/no-empty-file';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-empty-file', noEmptyFile, {
  valid: [
    { name: 'a statement', code: 'x();' },
    { name: 'an empty export makes a module', code: 'export {};' },
    { name: 'a directive followed by code', code: "'use strict';\nx();" },
    { name: 'a type declaration', code: 'type T = 1;' },
  ],
  invalid: [
    {
      name: 'a file with nothing in it',
      code: '',
      errors: [{ messageId: 'emptyFile' }],
    },
    {
      name: 'only comments',
      code: '// moved to ./other\n/* nothing here */',
      errors: [{ messageId: 'emptyFile' }],
    },
    {
      name: 'only a directive and empty statements',
      code: "'use strict';\n;;",
      errors: [{ messageId: 'emptyFile' }],
    },
    {
      name: 'a block comment and an empty statement',
      code: '/* nothing here */\n;',
      errors: [{ messageId: 'emptyFile' }],
    },
  ],
});
