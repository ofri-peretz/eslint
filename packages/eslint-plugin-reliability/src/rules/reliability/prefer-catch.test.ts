/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { preferCatch } from './prefer-catch';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('prefer-catch', preferCatch, {
  valid: [
    { name: 'allows then() with no arguments', code: 'prom.then()' },
    {
      name: 'allows then() with only a fulfilment handler',
      code: 'prom.then(fn)',
    },
    {
      name: 'allows chained then() calls that each take one handler',
      code: 'prom.then(fn1).then(fn2)',
    },
    {
      name: 'allows then() with a single arrow handler',
      code: 'prom.then(() => {})',
    },
    {
      name: 'allows then() with a single function handler',
      code: 'prom.then(function () {})',
    },
    { name: 'allows catch() with no arguments', code: 'prom.catch()' },
    {
      name: 'allows catch() followed by then()',
      code: 'prom.catch(handleErr).then(handle)',
    },
    {
      name: 'allows catch() with a rejection handler',
      code: 'prom.catch(handleErr)',
    },
    { name: 'spread', code: 'prom.then(a, ...rest)' },
    { name: 'other method', code: 'prom.finally(a, b)' },
    { name: 'plain call', code: 'then(a, b)' },
  ],
  invalid: [
    {
      name: 'two handlers is reported, not fixed',
      code: 'hey.then(fn1, fn2)',
      output: null,
      errors: [{ messageId: 'preferCatch' }],
    },
    {
      name: 'parenthesised handler',
      code: 'hey.then(fn1, (fn2))',
      output: null,
      errors: [{ messageId: 'preferCatch' }],
    },
    {
      name: 'null first argument',
      code: 'hey.then(null, fn2)',
      output: 'hey.catch(fn2)',
      errors: [{ messageId: 'preferCatch' }],
    },
    {
      name: 'undefined first argument',
      code: 'hey.then(undefined, fn2)',
      output: 'hey.catch(fn2)',
      errors: [{ messageId: 'preferCatch' }],
    },
    {
      name: 'parenthesised null and handler',
      code: 'hey.then((null), (fn2))',
      output: 'hey.catch((fn2))',
      errors: [{ messageId: 'preferCatch' }],
    },
    {
      name: 'arrow handlers',
      code: 'function foo() { hey.then(x => {}, () => {}) }',
      output: null,
      errors: [{ messageId: 'preferCatch' }],
    },
    {
      name: 'chain',
      code: `
        function foo() {
          hey.then(function a() { }, function b() {}).then(fn1, fn2)
        }
      `,
      output: null,
      errors: [{ messageId: 'preferCatch' }, { messageId: 'preferCatch' }],
    },
    {
      name: 'chained null first argument',
      code: 'a.then(f).then(null, g)',
      output: 'a.then(f).catch(g)',
      errors: [{ messageId: 'preferCatch' }],
    },
    {
      name: 'three arguments is not fixed',
      code: 'p.then(null, a, b)',
      output: null,
      errors: [{ messageId: 'preferCatch' }],
    },
    {
      name: 'optional call is not fixed',
      code: 'p.then?.(null, a)',
      output: null,
      errors: [{ messageId: 'preferCatch' }],
    },
    {
      name: 'computed key is not fixed',
      code: "p['then'](null, a)",
      output: null,
      errors: [{ messageId: 'preferCatch' }],
    },
    {
      name: 'optional member',
      code: 'p?.then(null, a)',
      output: 'p?.catch(a)',
      errors: [{ messageId: 'preferCatch' }],
    },
  ],
});
