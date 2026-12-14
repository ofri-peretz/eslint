/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { requireJoinSeparator } from './require-join-separator';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('require-join-separator', requireJoinSeparator, {
  valid: [
    { name: 'explicit separator', code: "list.join(',');" },
    { name: 'object receiver', code: 'const o = {}; o.join();' },
    { name: 'call with two args', code: "Array.prototype.join.call(a, '-');" },
    { name: 'spread arg', code: '[].join.call(...args);' },
    { name: 'other method', code: 'list.concat();' },
    { name: 'plain call', code: 'join();' },
    { name: 'unrelated call member', code: 'foo.call(x);' },
    { name: 'join.call on non-array', code: 'foo.join.call(x);' },
  ],
  invalid: [
    {
      name: 'bare join',
      code: 'const s = list.join();',
      output: "const s = list.join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'Array.prototype.join.call',
      code: 'Array.prototype.join.call(arrayLike);',
      output: "Array.prototype.join.call(arrayLike, ',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: '[].join.call',
      code: '[].join.call(arrayLike);',
      output: "[].join.call(arrayLike, ',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'optional join',
      code: 'list?.join();',
      output: "list?.join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
  ],
});
