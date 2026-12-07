/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noBlanketEslintDisable } from '../../rules/conventions/no-blanket-eslint-disable';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
  // The fixtures are directives that suppress nothing; ESLint's own
  // unused-directive report is not what this rule tests.
  linterOptions: { reportUnusedDisableDirectives: 'off' },
});

ruleTester.run('no-blanket-eslint-disable', noBlanketEslintDisable, {
  valid: [
    {
      name: 'a disable that names its rule',
      code: '/* eslint-disable no-console */',
    },
    {
      name: 'a next-line disable with a rule and a reason',
      code: '// eslint-disable-next-line no-console -- CLI output\nconsole.log(1);',
    },
    {
      name: 'a line disable with two rules',
      code: 'x(); // eslint-disable-line no-console, no-debugger',
    },
    { name: 'eslint-enable is not a disable', code: '/* eslint-enable */' },
    {
      name: 'prose that mentions the directive mid-comment',
      code: '// never write eslint-disable here',
    },
    {
      name: 'a longer word that only starts with the directive',
      code: '// eslint-disabled for now',
    },
  ],
  invalid: [
    {
      name: 'a file-wide disable with no rules',
      code: '/* eslint-disable */\nx();',
      errors: [
        { messageId: 'blanketDisable', data: { directive: 'eslint-disable' } },
      ],
    },
    {
      name: 'a next-line disable whose only text is a reason',
      code: '// eslint-disable-next-line -- flaky\nx();',
      errors: [
        {
          messageId: 'blanketDisable',
          data: { directive: 'eslint-disable-next-line' },
        },
      ],
    },
    {
      name: 'a bare line disable',
      code: 'x(); // eslint-disable-line',
      errors: [
        {
          messageId: 'blanketDisable',
          data: { directive: 'eslint-disable-line' },
        },
      ],
    },
  ],
});
