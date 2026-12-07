/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noLabelInSwitch } from './no-label-in-switch';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-label-in-switch', noLabelInSwitch, {
  valid: [
    {
      name: 'plain cases',
      code: 'switch (k) { case 1: a(); break; case 2: b(); }',
    },
    {
      name: 'a labelled loop outside the switch',
      code: 'outer: for (;;) { switch (k) { case 1: break outer; } }',
    },
    {
      name: 'a label nested in a block inside a case',
      code: 'switch (k) { case 1: { inner: for (;;) { break inner; } } }',
    },
  ],
  invalid: [
    {
      name: 'a label as the first statement of a case',
      code: 'switch (k) { case 1: two: b(); }',
      errors: [{ messageId: 'labelInSwitch', data: { label: 'two' } }],
    },
    {
      name: 'a dropped case keyword',
      code: 'switch (k) { case 1: a(); break; two: b(); break; }',
      errors: [
        { messageId: 'labelInSwitch', data: { label: 'two' }, column: 34 },
      ],
    },
    {
      name: 'a label in default',
      code: 'switch (k) { default: retry: for (;;) { continue retry; } }',
      errors: [{ messageId: 'labelInSwitch', data: { label: 'retry' } }],
    },
  ],
});
