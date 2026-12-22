/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noAlwaysZeroArithmetic } from './no-always-zero-arithmetic';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-always-zero-arithmetic', noAlwaysZeroArithmetic, {
  valid: [
    { name: 'multiply by one', code: 'const a = x * 1;' },
    { name: 'divide by zero is not this rule', code: 'const a = x / 0;' },
    { name: 'add zero', code: 'const a = x + 0;' },
    { name: 'or zero', code: 'const a = x | 0;' },
    {
      // cordis packages/cli/src/command.ts:239
      name: 'finite-number test',
      code: 'if (value * 0 === 0) {}',
    },
    {
      // cordis packages/fs/core/src/index.ts:131-143
      name: 'negated and reversed finite-number tests',
      code: 'const ok = 0 === value * 0 && !(a * 0 !== 0) && b * 0 == 0 && 0 != c * 0;',
    },
    { name: 'string zero', code: "const a = x * '0';" },
    {
      name: 'the first index of a written-out series',
      code: 'buf[pos + 0 * 3] = r; buf[pos + 1 * 3] = g;',
    },
    {
      name: 'the zero entry of a timer table',
      code: 'const timers = { d: 0 * T1, f: 64 * T1 };',
    },
    {
      name: 'the series sits in a nested statement of the same block',
      code: 'function f() { a(0 * 4); if (b) c(1 * 4); }',
    },
  ],
  invalid: [
    {
      name: 'zero on the right beside a series',
      code: 'const a = price * 0; const b = price * 2; const c = 2 * price;',
      errors: [{ messageId: 'alwaysZero' }],
    },
    {
      name: 'no other multiple of the same factor',
      code: 'const timers = { i: 0 * T4, f: 64 * T1 };',
      errors: [{ messageId: 'alwaysZero' }],
    },
    {
      name: 'the only other multiple is in another function',
      code: 'function f() { return 0 * w; } function g() { return 2 * w; }',
      errors: [{ messageId: 'alwaysZero' }],
    },
    {
      name: 'two zero multiples are not a series',
      code: 'const a = 0 * w; const b = 0 * w;',
      errors: [{ messageId: 'alwaysZero' }, { messageId: 'alwaysZero' }],
    },
    {
      name: 'a factor that is neither a name nor a number',
      code: 'const a = 0 * f(); const b = 1 * f();',
      errors: [{ messageId: 'alwaysZero' }],
    },
    {
      name: 'bitwise and is not an index series',
      code: 'const a = 0 & w; const b = 1 * w;',
      errors: [{ messageId: 'alwaysZero' }],
    },
    {
      name: 'product compared with a non-zero value',
      code: 'if (x * 0 === 1) {}',
      errors: [{ messageId: 'alwaysZero' }],
    },
    {
      name: 'product compared with ordering',
      code: 'if (x * 0 > 0) {}',
      errors: [{ messageId: 'alwaysZero' }],
    },
    {
      name: 'bitwise and with zero compared with zero',
      code: 'if ((x & 0) === 0) {}',
      errors: [{ messageId: 'alwaysZero' }],
    },
    {
      name: 'times zero',
      code: 'const a = x * 0;',
      errors: [{ messageId: 'alwaysZero' }],
    },
    {
      name: 'zero times',
      code: 'const a = 0 * x;',
      errors: [{ messageId: 'alwaysZero' }],
    },
    {
      name: 'and zero',
      code: 'const a = x & 0;',
      errors: [{ messageId: 'alwaysZero' }],
    },
    {
      name: 'zero and',
      code: 'const a = 0 & x;',
      errors: [{ messageId: 'alwaysZero' }],
    },
    {
      name: 'zero divided',
      code: 'const a = 0 / x;',
      errors: [{ messageId: 'alwaysZero' }],
    },
    {
      name: 'float zero',
      code: 'const a = x * 0.0;',
      errors: [{ messageId: 'alwaysZero' }],
    },
  ],
});
