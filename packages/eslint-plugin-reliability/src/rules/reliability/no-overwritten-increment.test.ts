/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noOverwrittenIncrement } from './no-overwritten-increment';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-overwritten-increment', noOverwrittenIncrement, {
  valid: [
    {
      name: 'a call-rooted target has no stable path',
      code: 'a().x = a().x++;',
    },
    { name: 'a plain postfix increment', code: `i++;` },
    { name: 'a prefix increment assigned back still steps', code: `i = ++i;` },
    { name: "assigning another variable's increment", code: `j = i++;` },
    { name: 'a compound assignment', code: `i += i++;` },
    { name: 'a computed member path is not compared', code: `a[k] = a[k]++;` },
    { name: 'different member paths', code: `this.a = this.b++;` },
  ],
  invalid: [
    {
      name: 'a string subscript is the same member',
      code: `this['count'] = this.count++;`,
      errors: [
        {
          messageId: 'uselessIncrement',
          suggestions: [
            { messageId: 'writeIncrement', output: `this.count++;` },
          ],
        },
      ],
    },
    {
      name: 'i = i++',
      code: `i = i++;`,
      errors: [
        {
          messageId: 'uselessIncrement',
          suggestions: [{ messageId: 'writeIncrement', output: `i++;` }],
        },
      ],
    },
    {
      name: 'i = i-- inside a loop',
      code: `while (i > 0) { i = i--; }`,
      errors: [
        {
          messageId: 'uselessIncrement',
          suggestions: [
            { messageId: 'writeIncrement', output: `while (i > 0) { i--; }` },
          ],
        },
      ],
    },
    {
      name: 'a member path',
      code: `this.count = this.count++;`,
      errors: [
        {
          messageId: 'uselessIncrement',
          suggestions: [
            { messageId: 'writeIncrement', output: `this.count++;` },
          ],
        },
      ],
    },
  ],
});
