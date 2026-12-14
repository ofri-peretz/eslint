/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noXorAsPower } from './no-xor-as-power';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-xor-as-power', noXorAsPower, {
  valid: [
    { name: 'exponent operator', code: 'const a = 2 ** 8;' },
    { name: 'hex literal is bit work', code: 'const a = 0xff ^ 1;' },
    { name: 'binary literal is bit work', code: 'const a = 0b10 ^ 1;' },
    { name: 'a variable operand', code: 'const a = x ^ 8;' },
    { name: 'a fraction is not a decimal integer', code: 'const a = 2.5 ^ 2;' },
    { name: 'another operator', code: 'const a = 2 | 8;' },
  ],
  invalid: [
    {
      name: 'two decimal integers',
      code: 'const a = 2 ^ 8;',
      errors: [
        {
          messageId: 'xorAsPower',
          column: 13,
          suggestions: [
            { messageId: 'useExponent', output: 'const a = 2 ** 8;' },
          ],
        },
      ],
    },
    {
      name: 'parenthesised operands',
      code: 'const a = (10) ^ (3);',
      errors: [
        {
          messageId: 'xorAsPower',
          suggestions: [
            { messageId: 'useExponent', output: 'const a = (10) ** (3);' },
          ],
        },
      ],
    },
    {
      name: 'numeric separators',
      code: 'const a = 1_000 ^ 2;',
      errors: [
        {
          messageId: 'xorAsPower',
          suggestions: [
            { messageId: 'useExponent', output: 'const a = 1_000 ** 2;' },
          ],
        },
      ],
    },
  ],
});
