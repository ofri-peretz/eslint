/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noCombinedCaseValues } from './no-combined-case-values';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-combined-case-values', noCombinedCaseValues, {
  valid: [
    { name: 'fall-through cases', code: `switch (x) { case 1: case 2: f(); }` },
    {
      name: 'switch (true) with conditions',
      code: `switch (true) { case a > 1 && a < 5: f(); }`,
    },
    {
      name: 'switch (false) with conditions',
      code: `switch (false) { case ok || retry: f(); }`,
    },
    {
      name: 'a nullish default value',
      code: `switch (x) { case y ?? 0: f(); }`,
    },
    { name: 'a default clause', code: `switch (x) { default: f(); }` },
  ],
  invalid: [
    {
      name: 'case with a comma',
      code: `switch (x) { case 1, 2: f(); }`,
      errors: [{ messageId: 'commaOrLogicalCase', data: { op: ',' } }],
    },
    {
      name: 'case with ||',
      code: `switch (status) { case 'open' || 'pending': f(); }`,
      errors: [{ messageId: 'commaOrLogicalCase', data: { op: '||' } }],
    },
    {
      name: 'case with &&',
      code: `switch (x) { case a && b: f(); }`,
      errors: [{ messageId: 'commaOrLogicalCase', data: { op: '&&' } }],
    },
  ],
});
