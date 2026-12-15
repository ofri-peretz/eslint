/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noAsyncFinallyCallback } from './no-async-finally-callback';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-async-finally-callback', noAsyncFinallyCallback, {
  valid: [
    { name: 'sync callback', code: 'p.finally(() => cleanup());' },
    { name: 'async generator', code: 'p.finally(async function* () {});' },
    { name: 'no args', code: 'p.finally();' },
    { name: 'then async', code: 'p.then(async () => {});' },
    { name: 'sync named', code: 'function done() {} p.finally(done);' },
    { name: 'unknown identifier', code: 'p.finally(done);' },
    { name: 'plain call', code: 'finally_(async () => {});' },
    { name: 'param identifier', code: 'function f(cb) { p.finally(cb); }' },
  ],
  invalid: [
    {
      name: 'async arrow',
      code: 'p.finally(async () => { await close(); });',
      errors: [{ messageId: 'asyncFinally' }],
    },
    {
      name: 'async function expression',
      code: 'p.finally(async function () {});',
      errors: [{ messageId: 'asyncFinally' }],
    },
    {
      name: 'async declaration',
      code: 'async function done() {} p.finally(done);',
      errors: [{ messageId: 'asyncFinally' }],
    },
    {
      name: 'async const',
      code: 'const done = async () => {}; p.finally(done);',
      errors: [{ messageId: 'asyncFinally' }],
    },
    {
      name: 'computed finally',
      code: "p['finally'](async () => {});",
      errors: [{ messageId: 'asyncFinally' }],
    },
  ],
});
