/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { maxLines } from './max-lines';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('max-lines', maxLines, {
  valid: [
    { name: 'allows a short file under the default limit', code: 'a();\nb();' },
    {
      name: 'allows blank and comment lines beyond the limit because they are not counted',
      code: 'a();\n\n// one\n/* two\n three */\nb();\n',
      options: [{ maximum: 2 }],
    },
    {
      name: 'allows an empty file when the maximum is zero',
      code: '',
      options: [{ maximum: 0 }],
    },
    {
      name: 'allows a one-line file when the options object sets no maximum',
      code: 'a();',
      options: [{}],
    },
  ],
  invalid: [
    {
      name: 'reports three code lines against a maximum of two',
      code: 'a();\nb();\nc();',
      options: [{ maximum: 2 }],
      errors: [{ messageId: 'maxLines', data: { count: 3, maximum: 2 } }],
    },
    {
      name: 'reports the lines inside a multi-line template literal, blank ones included',
      code: 'const a = `\n\n`; // trailing',
      options: [{ maximum: 2 }],
      errors: [{ messageId: 'maxLines', data: { count: 3, maximum: 2 } }],
    },
    {
      name: 'reports a file of 1001 lines under the default maximum of 1000',
      code: 'a();\n'.repeat(1001),
      errors: [{ messageId: 'maxLines', data: { count: 1001, maximum: 1000 } }],
    },
  ],
});
