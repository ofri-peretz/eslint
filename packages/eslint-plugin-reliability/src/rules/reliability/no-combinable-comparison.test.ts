/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noCombinableComparison } from './no-combinable-comparison';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-combinable-comparison', noCombinableComparison, {
  valid: [
    { name: 'optional chain both sides', code: 'a?.b === c || a?.b < c;' },
    { name: 'optional chain one side differs', code: 'a.b === c || a?.b < c;' },
    { name: 'different operands', code: 'a === b || a < c;' },
    { name: 'no reduction', code: 'a < b || a <= b;' },
    { name: 'not comparisons', code: 'a || b;' },
    { name: 'nullish', code: '(a === b) ?? (a < b);' },
    { name: 'call operands', code: 'f() === b || f() < b;' },
    { name: 'regex operand', code: 'a === /x/ || a < /x/;' },
    { name: 'optional member', code: 'a?.b === c || a?.b < c;' },
    { name: 'right not comparison', code: 'a === b || c;' },
    { name: 'different member', code: 'a.x === b || a.y < b;' },
    { name: 'computed vs static', code: 'a[k] === b || a.k < b;' },
    { name: 'different literal', code: 'a === 1 || a < 2;' },
  ],
  invalid: [
    {
      name: 'equal or less',
      code: 'if (a === b || a < b) {}',
      errors: [{ messageId: 'combinable' }],
    },
    {
      name: 'less or greater',
      code: 'const ne = x < y || x > y;',
      errors: [{ messageId: 'combinable' }],
    },
    {
      name: 'flipped operands',
      code: 'a <= b && b <= a;',
      errors: [{ messageId: 'combinable' }],
    },
    {
      name: 'member and literal',
      code: 'this.n >= 0 && this.n !== 0;',
      errors: [{ messageId: 'combinable' }],
    },
    {
      name: 'computed members',
      code: 'a[i] <= 1 && a[i] !== 1;',
      errors: [{ messageId: 'combinable' }],
    },
    {
      name: 'equal or greater swapped',
      code: 'a > b || b === a;',
      errors: [{ messageId: 'combinable' }],
    },
    {
      name: 'ts as',
      code: '(a as number) === b || (a as number) < b;',
      errors: [{ messageId: 'combinable' }],
    },
  ],
});
