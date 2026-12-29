/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noSmallSwitch } from './no-small-switch';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-small-switch', noSmallSwitch, {
  valid: [
    {
      name: 'allows a switch with two cases',
      code: 'switch (a) { case 1: break; case 2: break; }',
    },
    {
      name: 'allows a switch with two cases and a default',
      code: 'switch (a) { case 1: break; case 2: break; default: c(); }',
    },
    {
      name: 'allows one case with an exhaustiveness check assigned to never',
      code: 'switch (a) { case 1: break; default: const x: never = a; }',
    },
    {
      name: 'allows one case with an assertNever call in the default',
      code: 'switch (a) { case 1: break; default: assertNever(a); }',
    },
  ],
  invalid: [
    {
      name: 'reports an empty switch',
      code: 'switch (a) {}',
      errors: [{ messageId: 'smallSwitch' }],
    },
    {
      name: 'reports a switch with a single case',
      code: 'switch (a) { case 1: break; }',
      errors: [{ messageId: 'smallSwitch' }],
    },
    {
      name: 'reports one case with an ordinary default',
      code: 'switch (a) { case 1: break; default: b(); }',
      errors: [{ messageId: 'smallSwitch' }],
    },
    {
      name: 'reports a `never` that is not the discriminant',
      code: 'switch (x) { case 1: break; default: const exhaustive: never = y; }',
      errors: [{ messageId: 'smallSwitch' }],
    },
  ],
});
