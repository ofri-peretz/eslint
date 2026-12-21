/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noNestedSwitch } from '../../rules/maintainability/no-nested-switch';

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

ruleTester.run('no-nested-switch', noNestedSwitch, {
  valid: [
    { name: 'a flat switch', code: 'switch (a) { case 1: x(); }' },
    {
      name: 'sequential switches',
      code: 'switch (a) { case 1: x(); }\nswitch (b) { case 1: y(); }',
    },
    {
      name: 'a switch after a nested one finished',
      code: 'switch (a) { case 1: switch (b) { case 1: x(); } }\nswitch (c) { case 1: y(); }'.split(
        '\n',
      )[1],
    },
  ],
  invalid: [
    {
      name: 'direct nesting',
      code: 'switch (a) { case 1: switch (b) { case 1: x(); } }',
      errors: [{ messageId: 'nestedSwitch' }],
    },
    {
      name: 'nesting through a function',
      code: 'switch (a) { case 1: f(() => { switch (b) { case 1: x(); } }); }',
      errors: [{ messageId: 'nestedSwitch' }],
    },
    {
      name: 'three deep reports both inner switches',
      code: 'switch (a) { case 1: switch (b) { case 1: switch (c) { case 1: x(); } } }',
      errors: [{ messageId: 'nestedSwitch' }, { messageId: 'nestedSwitch' }],
    },
  ],
});
