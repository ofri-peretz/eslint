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
  ],
  invalid: [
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
