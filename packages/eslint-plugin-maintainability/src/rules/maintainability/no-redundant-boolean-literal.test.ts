/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noRedundantBooleanLiteral } from '../../rules/maintainability/no-redundant-boolean-literal';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-redundant-boolean-literal', noRedundantBooleanLiteral, {
  valid: [
    {
      name: 'strict comparison keeps the type check',
      code: 'if (a === true) f();',
    },
    { name: 'plain condition', code: 'if (a) f();' },
    { name: 'right || literal as a value', code: 'const v = a || false;' },
    { name: 'nullish coalescing', code: 'const v = a ?? true;' },
    { name: 'negation of a variable', code: 'const v = !a;' },
    { name: 'comparison with a non-boolean literal', code: 'if (a == 1) f();' },
  ],
  invalid: [
    {
      name: 'x == true',
      code: 'if (a == true) f();',
      errors: [{ messageId: 'redundantBoolean', column: 10 }],
    },
    {
      name: 'false != x',
      code: 'if (false != a) f();',
      errors: [{ messageId: 'redundantBoolean', column: 5 }],
    },
    {
      name: 'x && true',
      code: 'const v = a && true;',
      errors: [{ messageId: 'redundantBoolean', column: 16 }],
    },
    {
      name: 'true && x',
      code: 'const v = true && a;',
      errors: [{ messageId: 'redundantBoolean', column: 11 }],
    },
    {
      name: 'false || x',
      code: 'const v = false || a;',
      errors: [{ messageId: 'redundantBoolean', column: 11 }],
    },
    {
      name: 'x || false in an if',
      code: 'if (a || false) f();',
      errors: [{ messageId: 'redundantBoolean', column: 10 }],
    },
    {
      name: 'x || true in a ternary test',
      code: 'const v = (a || true) ? 1 : 2;',
      errors: [{ messageId: 'redundantBoolean', column: 17 }],
    },
    {
      name: '!true',
      code: 'const v = !true;',
      errors: [{ messageId: 'redundantBoolean', column: 12 }],
    },
  ],
});
