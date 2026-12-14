/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noAccidentalBitwiseOperator } from './no-accidental-bitwise-operator';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-accidental-bitwise-operator', noAccidentalBitwiseOperator, {
  valid: [
    { name: 'logical guard', code: 'const v = obj && obj.prop;' },
    { name: 'numeric flags', code: 'const f = a | 4;' },
    { name: 'bit mask', code: 'const m = a & b.mask;' },
    { name: 'number or-assign', code: 'x |= 1;' },
    { name: 'identifier right', code: 'x | y;' },
    { name: 'other operator', code: "x + 'a';" },
    { name: 'null literal', code: 'x | null;' },
  ],
  invalid: [
    {
      name: 'guard with &',
      code: 'const v = obj & obj.prop;',
      errors: [{ messageId: 'accidentalBitwise' }],
    },
    {
      name: 'guard with & on a computed member',
      code: 'const v = obj & obj[key];',
      errors: [{ messageId: 'accidentalBitwise' }],
    },
    {
      name: 'object fallback',
      code: 'const o = options | {};',
      errors: [{ messageId: 'accidentalBitwise' }],
    },
    {
      name: 'or-assign array',
      code: 'list |= [];',
      errors: [{ messageId: 'accidentalBitwise' }],
    },
    {
      name: 'string fallback',
      code: "const s = name | 'anon';",
      errors: [{ messageId: 'accidentalBitwise' }],
    },
    {
      name: 'boolean fallback',
      code: 'const b = flag | true;',
      errors: [{ messageId: 'accidentalBitwise' }],
    },
    {
      name: 'function fallback',
      code: 'const f = cb | (() => {});',
      errors: [{ messageId: 'accidentalBitwise' }],
    },
    {
      name: 'template fallback',
      code: 'const t = s | `x`;',
      errors: [{ messageId: 'accidentalBitwise' }],
    },
    {
      name: 'class fallback',
      code: 'const C = K | class {};',
      errors: [{ messageId: 'accidentalBitwise' }],
    },
    {
      name: 'function expression fallback',
      code: 'const g = h | function () {};',
      errors: [{ messageId: 'accidentalBitwise' }],
    },
  ],
});
