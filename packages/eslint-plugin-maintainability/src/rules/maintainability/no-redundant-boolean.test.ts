/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noRedundantBoolean } from '../../rules/maintainability/no-redundant-boolean';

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

ruleTester.run('no-redundant-boolean', noRedundantBoolean, {
  valid: [
    { name: 'a unary that is not negation', code: 'x = -1; if (-a) {}' },
    { name: 'a logical without literals', code: 'if (a && b) {}' },
    { name: 'strict compare with a literal', code: 'if (a === true) {}' },
    { name: 'strict not-equal', code: 'if (a !== false) {}' },
    {
      name: 'a boolean-literal default in a value position',
      code: 'x = a || false;',
    },
    {
      name: 'a literal returned from logical in a value position',
      code: 'x = a && true;',
    },
    { name: 'plain negation', code: 'if (!a) {}' },
    { name: 'a non-boolean literal in loose compare', code: 'if (a == 1) {}' },
  ],
  invalid: [
    {
      name: 'literal on the left of ==',
      code: 'if (true == a) {}',
      errors: [{ messageId: 'redundantBoolean' }],
    },
    {
      name: 'literal on the left of &&',
      code: 'if (true && a) {}',
      errors: [{ messageId: 'redundantBoolean' }],
    },
    {
      name: 'loose equals true',
      code: 'if (a == true) {}',
      errors: [{ messageId: 'redundantBoolean' }],
    },
    {
      name: 'loose not-equals false',
      code: 'if (a != false) {}',
      errors: [{ messageId: 'redundantBoolean' }],
    },
    {
      name: 'not a literal',
      code: 'x = !true;',
      errors: [{ messageId: 'redundantBoolean' }],
    },
    {
      name: 'literal operand in an if test',
      code: 'if (a && true) {}',
      errors: [{ messageId: 'redundantBoolean' }],
    },
    {
      name: 'literal operand in a ternary test',
      code: 'x = (a || false) ? 1 : 2;',
      errors: [{ messageId: 'redundantBoolean' }],
    },
    {
      name: 'literal operand under negation',
      code: 'x = !(a && true);',
      errors: [{ messageId: 'redundantBoolean' }],
    },
    {
      name: 'literal operand as a statement',
      code: 'a || false;',
      errors: [{ messageId: 'redundantBoolean' }],
    },
    {
      name: 'nested logical in a while test',
      code: 'while (a && (b || false)) {}',
      errors: [{ messageId: 'redundantBoolean' }],
    },
  ],
});
