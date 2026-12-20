/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { maxSwitchCases } from '../../rules/maintainability/max-switch-cases';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('max-switch-cases', maxSwitchCases, {
  valid: [
    {
      name: 'within the default limit',
      code: 'switch (a) { case 1: f(); break; case 2: g(); }',
    },
    {
      name: 'empty fall-through cases are free',
      code: 'switch (a) { case 1: case 2: case 3: f(); }',
      options: [{ max: 1 }],
    },
    {
      name: 'default is not counted',
      code: 'switch (a) { case 1: f(); break; default: g(); }',
      options: [{ max: 1 }],
    },
    {
      name: 'exactly at the limit',
      code: 'switch (a) { case 1: f(); case 2: g(); }',
      options: [{ max: 2 }],
    },
  ],
  invalid: [
    {
      name: 'one over the limit',
      code: 'switch (a) { case 1: f(); break; case 2: g(); break; }',
      options: [{ max: 1 }],
      errors: [
        {
          messageId: 'tooManyCases',
          data: { count: '2', max: '1' },
          line: 1,
          column: 1,
          endColumn: 7,
        },
      ],
    },
    {
      name: 'default limit of 30',
      code:
        'switch (a) {' +
        Array.from({ length: 31 }, (_, i) => ` case ${i}: f();`).join('') +
        ' }',
      errors: [{ messageId: 'tooManyCases', data: { count: '31', max: '30' } }],
    },
    {
      name: 'nested switch is reported on its own',
      code: 'switch (a) { case 1: switch (b) { case 1: f(); case 2: g(); } }',
      options: [{ max: 1 }],
      errors: [{ messageId: 'tooManyCases', line: 1, column: 22 }],
    },
  ],
});
