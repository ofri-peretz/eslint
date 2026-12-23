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
    {
      // @found real-source scan (adoption-campaign l782)
      name: 'FP: BigNumber held in a const',
      code: "import BigNumber from 'bignumber.js'; const amount = new BigNumber(x); amount.toFixed();",
    },
    {
      name: 'called without new',
      code: "import BigNumber from 'bignumber.js'; BigNumber(x).toFixed();",
    },
    {
      name: 'const of a call',
      code: "const { Decimal } = require('decimal.js'); const d = Decimal(x); d.toFixed();",
    },
    {
      name: 'annotated parameter',
      code: "import Big from 'big.js'; function f(amount: Big) { return amount.toFixed(); }",
    },
    { name: 'explicit digits', code: 'n.toFixed(2);' },
    { name: 'optional call', code: 'n.toFixed?.();' },
    { name: 'new receiver', code: 'new Big(1).toFixed();' },
    { name: 'other method', code: 'n.toPrecision();' },
    { name: 'plain call', code: 'toFixed();' },
  ],
  invalid: [
    {
      name: 'destructured part of a decimal',
      code: "import Big from 'big.js'; const [a] = new Big(1); a.toFixed();",
      output: "import Big from 'big.js'; const [a] = new Big(1); a.toFixed(0);",
      errors: [{ messageId: 'missingDigits' }],
    },
    {
      name: 'number from a BigNumber',
      code: "import BigNumber from 'bignumber.js'; const n = BigNumber(x).toNumber(); n.toFixed();",
      output:
        "import BigNumber from 'bignumber.js'; const n = BigNumber(x).toNumber(); n.toFixed(0);",
      errors: [{ messageId: 'missingDigits' }],
    },
    {
      name: 'number annotation',
      code: 'function f(n: number) { n.toFixed(); }',
      output: 'function f(n: number) { n.toFixed(0); }',
      errors: [{ messageId: 'missingDigits' }],
    },
    {
      name: 'local type named like a library',
      code: 'function f(n: Big) { n.toFixed(); }',
      output: 'function f(n: Big) { n.toFixed(0); }',
      errors: [{ messageId: 'missingDigits' }],
    },
    {
      name: 'call to another module',
      code: "import round from './round'; const n = round(x); n.toFixed();",
      output: "import round from './round'; const n = round(x); n.toFixed(0);",
      errors: [{ messageId: 'missingDigits' }],
    },
    {
      name: 'reassignable binding',
      code: "import Big from 'big.js'; let n = Big(x); n = 1; n.toFixed();",
      output: "import Big from 'big.js'; let n = Big(x); n = 1; n.toFixed(0);",
      errors: [{ messageId: 'missingDigits' }],
    },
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
