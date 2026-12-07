/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noNegatedComparison } from '../../rules/maintainability/no-negated-comparison';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-negated-comparison', noNegatedComparison, {
  valid: [
    { name: 'the inverse operator written directly', code: 'a !== b;' },
    {
      name: 'a relational comparison: !(a < b) is not a >= b for NaN',
      code: '!(a < b);',
    },
    { name: 'negating a call', code: '!f(a === b);' },
    { name: 'a typeof unary', code: 'typeof (a === b);' },
    { name: 'negating a logical expression', code: '!(a && b);' },
  ],
  invalid: [
    {
      name: 'negated strict equality',
      code: 'if (!(a === b)) go();',
      errors: [
        {
          messageId: 'negatedComparison',
          data: { operator: '===', inverse: '!==' },
        },
      ],
    },
    {
      name: 'negated strict inequality',
      code: 'const x = !(a !== b);',
      errors: [
        {
          messageId: 'negatedComparison',
          data: { operator: '!==', inverse: '===' },
        },
      ],
    },
    {
      name: 'negated loose equality and inequality',
      code: '!(a == b) || !(a != b);',
      errors: [
        {
          messageId: 'negatedComparison',
          data: { operator: '==', inverse: '!=' },
        },
        {
          messageId: 'negatedComparison',
          data: { operator: '!=', inverse: '==' },
        },
      ],
    },
  ],
});
