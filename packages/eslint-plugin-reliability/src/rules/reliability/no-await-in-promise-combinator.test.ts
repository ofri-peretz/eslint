/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noAwaitInPromiseCombinator } from './no-await-in-promise-combinator';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-await-in-promise-combinator', noAwaitInPromiseCombinator, {
  valid: [
    {
      name: 'promises passed unawaited run concurrently',
      code: 'async () => Promise.all([a(), b()]);',
    },
    {
      name: 'awaiting the combinator itself',
      code: 'async () => { await Promise.allSettled([a(), b()]); };',
    },
    {
      name: 'an await nested inside an element callback',
      code: 'async () => Promise.all(xs.map(async (x) => await f(x)));',
    },
    {
      name: 'a combinator of another object',
      code: 'async () => Q.all([await a()]);',
    },
    {
      name: 'a computed key that is not a static string',
      code: 'async () => Promise[k]([await a()]);',
    },
    {
      name: 'an array built elsewhere',
      code: 'async () => Promise.all(list);',
    },
    {
      name: 'a method that is not a combinator',
      code: 'async () => Promise.resolve([await a()]);',
    },
  ],
  invalid: [
    {
      name: "the bracket spelling Promise['all']",
      code: "async () => Promise['all']([await a()]);",
      errors: [{ messageId: 'awaitInCombinator', data: { method: 'all' } }],
    },
    {
      name: 'each awaited element of Promise.all is reported',
      code: 'async () => Promise.all([await a(), await b()]);',
      errors: [
        { messageId: 'awaitInCombinator', data: { method: 'all' } },
        { messageId: 'awaitInCombinator', data: { method: 'all' } },
      ],
    },
    {
      name: 'an awaited element beside a plain one in Promise.race',
      code: 'async () => Promise.race([await a(), b()]);',
      errors: [{ messageId: 'awaitInCombinator', data: { method: 'race' } }],
    },
    {
      name: 'allSettled and any are combinators too',
      code: 'async () => { await Promise.allSettled([await a()]); await Promise.any([, await b()]); };',
      errors: [
        { messageId: 'awaitInCombinator', data: { method: 'allSettled' } },
        { messageId: 'awaitInCombinator', data: { method: 'any' } },
      ],
    },
  ],
});
