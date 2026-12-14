/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { requireToFixedDigits } from './require-to-fixed-digits';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('require-to-fixed-digits', requireToFixedDigits, {
  valid: [
    { name: 'explicit digits', code: 'n.toFixed(2);' },
    { name: 'optional call', code: 'n.toFixed?.();' },
    { name: 'new receiver', code: 'new Big(1).toFixed();' },
    { name: 'other method', code: 'n.toPrecision();' },
    { name: 'plain call', code: 'toFixed();' },
  ],
  invalid: [
    {
      name: 'bare toFixed',
      code: 'const s = n.toFixed();',
      output: 'const s = n.toFixed(0);',
      errors: [{ messageId: 'missingDigits' }],
    },
    {
      name: 'computed name',
      code: "price['toFixed']();",
      output: "price['toFixed'](0);",
      errors: [{ messageId: 'missingDigits' }],
    },
    {
      name: 'literal receiver',
      code: '(1.5).toFixed();',
      output: '(1.5).toFixed(0);',
      errors: [{ messageId: 'missingDigits' }],
    },
  ],
});
