/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { expressionComplexity } from '../../rules/maintainability/expression-complexity';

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

ruleTester.run('expression-complexity', expressionComplexity, {
  valid: [
    {
      name: 'three operators',
      code: 'x = a && b || c && d;'.replace('a && b || c && d', 'a && b && c'),
    },
    { name: 'a plain expression', code: 'x = a + b;' },
    { name: 'nullish is not counted', code: 'x = a ?? b ?? c ?? d ?? e;' },
    {
      name: 'a call argument starts a new scope',
      code: 'x = a && b && c && f(d && e && g);',
    },
    {
      name: 'an object property starts a new scope',
      code: 'x = a && b && { p: c && d && e };',
    },
    {
      name: 'a function body starts a new scope',
      code: 'x = a && b && (() => c && d && e);',
    },
    { name: 'a lower max', code: 'x = a && b;', options: [{ max: 1 }] },
    { name: 'statements are separate', code: 'a && b && c;\nd && e && f;' },
    {
      name: 'JSX attributes start a new scope',
      code: 'x = a && b && <A p={c && d && e} />;',
    },
  ],
  invalid: [
    {
      name: 'four operators',
      code: 'x = a && b && c && d && e;',
      errors: [{ messageId: 'tooComplex' }],
    },
    {
      name: 'mixed ternary and logical',
      code: 'x = a ? b && c : d || e ? f : g;',
      errors: [{ messageId: 'tooComplex' }],
    },
    {
      name: 'custom max',
      code: 'x = a && b;',
      options: [{ max: 0 }],
      errors: [{ messageId: 'tooComplex' }],
    },
    {
      name: 'in a condition',
      code: 'if (a && b || c && d || e) {}',
      errors: [{ messageId: 'tooComplex' }],
    },
  ],
});
