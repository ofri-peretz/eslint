/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noLiteralCall } from './no-literal-call';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-literal-call', noLiteralCall, {
  valid: [
    { name: 'function call', code: 'foo("a");' },
    { name: 'method on literal', code: '"abc".toUpperCase();' },
    { name: 'tagged template', code: 'tag`abc`;' },
    { name: 'literal as argument', code: 'foo("a", 1);' },
    { name: 'iife', code: '(function () {})();' },
    { name: 'member call', code: 'a.b(1);' },
  ],
  invalid: [
    {
      name: 'string',
      code: '"abc"();',
      errors: [{ messageId: 'literalCall' }],
    },
    { name: 'number', code: '42(1);', errors: [{ messageId: 'literalCall' }] },
    { name: 'null', code: 'null();', errors: [{ messageId: 'literalCall' }] },
    { name: 'regex', code: '/a/();', errors: [{ messageId: 'literalCall' }] },
    {
      name: 'missing operator',
      code: 'const x = "a" ("b");',
      errors: [{ messageId: 'literalCall' }],
    },
    {
      name: 'template',
      code: '`a`();',
      errors: [{ messageId: 'literalCall' }],
    },
  ],
});
