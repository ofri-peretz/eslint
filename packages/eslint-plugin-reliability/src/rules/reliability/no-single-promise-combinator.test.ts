/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noSinglePromiseCombinator } from './no-single-promise-combinator';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-single-promise-combinator', noSinglePromiseCombinator, {
  valid: [
    { name: 'two promises', code: 'Promise.all([a(), b()]);' },
    {
      name: 'allSettled of one changes the result shape, so it is left alone',
      code: 'Promise.allSettled([a()]);',
    },
    { name: 'a spread may hold many promises', code: 'Promise.all([...ps]);' },
    { name: 'an empty array', code: 'Promise.race([]);' },
    { name: 'an array built elsewhere', code: 'Promise.all(ps);' },
    { name: 'a hole is not a promise', code: 'Promise.all([,]);' },
  ],
  invalid: [
    {
      name: 'Promise.all of one awaited promise',
      code: 'async () => { const [x] = await Promise.all([a()]); };',
      errors: [{ messageId: 'singleCombinator', data: { method: 'all' } }],
    },
    {
      name: 'Promise.race of one',
      code: 'Promise.race([p]);',
      errors: [{ messageId: 'singleCombinator', data: { method: 'race' } }],
    },
    {
      name: 'Promise.any of one',
      code: 'Promise.any([fetch(u)]);',
      errors: [{ messageId: 'singleCombinator', data: { method: 'any' } }],
    },
  ],
});
