/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noRedundantComparison } from '../../rules/maintainability/no-redundant-comparison';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

ruleTester.run('no-redundant-comparison', noRedundantComparison, {
  valid: [
    { name: 'a single comparison', code: 'if (a === b && a === 1) {}' },
    {
      name: 'a repeat with no equality link',
      code: 'if (a === 1 && a === 1) {}',
    },
    {
      name: 'the same name on both sides',
      code: 'if (a === a && a === 1 && a === 1) {}',
    },
    {
      name: 'a repeat of a different value',
      code: 'if (a === b && a === 1 && b === 2) {}',
    },
    {
      name: 'a comparison of an unlinked name',
      code: 'if (a === b && c === 1) {}',
    },
    {
      name: 'a comparison with a non-literal',
      code: 'if (a === b && a === c.d && b === c.d) {}',
    },
    {
      name: 'a strict-not-equal operator',
      code: 'if (a === b && a !== 1 && b !== 1) {}',
    },
    {
      name: 'a call between the operands',
      code: 'if (a === b && a === 1 && f() && b === 1) {}',
    },
    {
      name: 'an or inside the chain',
      code: 'if (a === b && (x || a === 1 && b === 1)) {}',
    },
    { name: 'a top-level or', code: 'if (a === b || a === 1 && b === 1) {}' },
    {
      name: 'a nested chain that is not redundant',
      code: 'if (a === b && (a === 1 || b === 2)) {}',
    },
    {
      name: 'an or of the same value inside the chain',
      code: 'if (a === b && (a === 1 || b === 1)) {}',
    },
    {
      name: 'literals on the left with different values',
      code: "if (a === b && 'x' === a && 'y' === b) {}",
    },
    {
      name: 'a literal against a member on the left',
      code: 'if (a === b && 1 === c.d && 1 === c.d) {}',
    },
    {
      name: 'a member against an identifier on the left',
      code: 'if (a === b && c.d === a && c.d === a) {}',
    },
    {
      name: 'a member against a literal',
      code: 'if (a === b && c.d === 1 && c.d === 1) {}',
    },
  ],
  invalid: [
    {
      name: 'a comparison implied by an equality link',
      code: 'if (a === b && a === 1 && b === 1) {}',
      errors: [{ messageId: 'redundantComparison' }],
    },
    {
      name: 'the later of two equal comparisons',
      code: 'if (a === 1 && a === 1 && a === b) {}',
      errors: [{ messageId: 'redundantComparison' }],
    },
    {
      name: 'a transitive equality chain needing two passes',
      code: 'if (b === c && a === b && a === 1 && c === 1) {}',
      errors: [{ messageId: 'redundantComparison' }],
    },
    {
      name: 'a literal on the left and a string value',
      code: "if (a === b && 'x' === a && 'x' === b) {}",
      errors: [{ messageId: 'redundantComparison' }],
    },
    {
      name: 'a nested && group flattens into the chain',
      code: 'if (a === b && (a === 1 && b === 1)) {}',
      errors: [{ messageId: 'redundantComparison' }],
    },
    {
      name: 'the chain is an operand of an or',
      code: 'if (x || a === b && a === 1 && b === 1) {}',
      errors: [{ messageId: 'redundantComparison' }],
    },
    {
      name: 'an equality link found only on the second pass, from a later name',
      code: 'if (b === c && a === b && c === 1 && a === 1) {}',
      errors: [{ messageId: 'redundantComparison' }],
    },
    {
      name: 'two redundant repeats report twice',
      code: 'if (a === b && a === 1 && b === 1 && a === 1) {}',
      errors: [
        { messageId: 'redundantComparison' },
        { messageId: 'redundantComparison' },
      ],
    },
  ],
});
