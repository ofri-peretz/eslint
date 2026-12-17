/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noNestedAssignment } from '../../rules/maintainability/no-nested-assignment';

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

ruleTester.run('no-nested-assignment', noNestedAssignment, {
  valid: [
    { name: 'a statement', code: 'a = 1;' },
    { name: 'chained assignment', code: 'a = b = 1;' },
    { name: 'declarator init', code: 'var a = (b = 1);' },
    { name: 'sequence', code: 'a = 1, b = 2;' },
    { name: 'arrow body', code: 'const f = () => (a = 1);' },
    { name: 'for init and update', code: 'for (i = 0; i < 3; i = i + 1) {}' },
    { name: 'while read idiom', code: 'while ((m = re.exec(s)) !== null) {}' },
    { name: 'do-while test', code: 'do {} while ((a = next()));' },
    { name: 'while test', code: 'while ((a = next())) {}' },
    { name: 'for test', code: 'for (; (a = next()); ) {}' },
    { name: 'short-circuit statement', code: 'ok && (a = 1);' },
  ],
  invalid: [
    {
      name: 'in an if test',
      code: 'if ((a = b)) {}',
      errors: [{ messageId: 'nestedAssignment' }],
    },
    {
      name: 'in a call argument',
      code: 'f(a = 1);',
      errors: [{ messageId: 'nestedAssignment' }],
    },
    {
      name: 'in a return',
      code: 'function f() { return (a = 1); }',
      errors: [{ messageId: 'nestedAssignment' }],
    },
    {
      name: 'in a comparison outside a loop',
      code: 'if ((a = b) === 1) {}',
      errors: [{ messageId: 'nestedAssignment' }],
    },
    {
      name: 'left operand of a logical',
      code: 'x = (a = 1) && b;',
      errors: [{ messageId: 'nestedAssignment' }],
    },
  ],
});
