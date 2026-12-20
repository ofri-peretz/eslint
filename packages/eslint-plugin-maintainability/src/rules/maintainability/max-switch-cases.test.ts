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
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

ruleTester.run('max-switch-cases', maxSwitchCases, {
  valid: [
    {
      name: 'a small switch',
      code: 'switch (a) { case 1: x(); break; case 2: y(); break; default: z(); }',
    },
    {
      name: 'empty fall-through cases are not counted',
      code: 'switch (a) { case 1: case 2: case 3: x(); }',
      options: [{ max: 1 }],
    },
    {
      name: 'exactly max cases',
      code: 'switch (a) { case 1: x(); case 2: y(); }',
      options: [{ max: 2 }],
    },
    {
      name: 'default is not a case',
      code: 'switch (a) { case 1: x(); default: y(); }',
      options: [{ max: 1 }],
    },
  ],
  invalid: [
    {
      name: 'one over max',
      code: 'switch (a) { case 1: x(); case 2: y(); }',
      options: [{ max: 1 }],
      errors: [{ messageId: 'tooManyCases' }],
    },
    {
      name: 'default max is 30',
      code:
        'switch (a) {' +
        Array.from({ length: 31 }, (_, i) => ` case ${i}: x();`).join('') +
        '}',
      errors: [{ messageId: 'tooManyCases' }],
    },
    {
      name: 'cases with bodies are counted, fall-through ones are not',
      code: 'switch (a) { case 1: case 2: x(); break; case 3: y(); break; }',
      options: [{ max: 1 }],
      errors: [{ messageId: 'tooManyCases' }],
    },
  ],
});
