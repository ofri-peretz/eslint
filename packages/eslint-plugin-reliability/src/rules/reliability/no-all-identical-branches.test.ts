/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noAllIdenticalBranches } from './no-all-identical-branches';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-all-identical-branches', noAllIdenticalBranches, {
  valid: [
    {
      name: 'comments inside a branch record why it matches',
      code: 'if (a) { // fast path\n save(); } else { // slow path, same call for now\n save(); }',
    },
    { name: 'different branches', code: 'if (a) { x(); } else { y(); }' },
    {
      name: 'no final else: the condition still matters',
      code: 'if (a) { x(); } else if (b) { x(); }',
    },
    { name: 'a lone if', code: 'if (a) { x(); }' },
    { name: 'all empty', code: 'if (a) {} else {}' },
    {
      name: 'switch without default',
      code: 'switch (k) { case 1: x(); break; case 2: x(); break; }',
    },
    {
      name: 'switch with a different default',
      code: 'switch (k) { case 1: x(); break; default: y(); }',
    },
    {
      name: 'stacked labels share one body',
      code: 'switch (k) { case 1: case 2: default: x(); }',
    },
    { name: 'different ternary arms', code: 'const v = c ? a : b;' },
    {
      name: 'the else-if is checked from the head only',
      code: 'if (a) { y(); } else if (b) { x(); } else { x(); }',
    },
  ],
  invalid: [
    {
      name: 'if/else with the same body',
      code: 'if (a) { save(); } else { save(); }',
      errors: [{ messageId: 'allIdentical', data: { kind: 'if/else chain' } }],
    },
    {
      name: 'braces do not matter',
      code: 'if (a) save(); else { save(); }',
      errors: [{ messageId: 'allIdentical' }],
    },
    {
      name: 'a three-way chain',
      code: 'if (a) { x(); y(); } else if (b) { x(); y(); } else { x(); y(); }',
      errors: [{ messageId: 'allIdentical', line: 1, column: 1 }],
    },
    {
      name: 'a switch whose cases all match default',
      code: 'switch (k) { case 1: run(); break; case 2: run(); break; default: run(); }',
      errors: [{ messageId: 'allIdentical', data: { kind: 'switch' } }],
    },
    {
      name: 'a block-bodied case',
      code: 'switch (k) { case 1: { run(); break; } default: run(); }',
      errors: [{ messageId: 'allIdentical' }],
    },
    {
      name: 'a ternary with the same arms',
      code: 'const v = c ? a.b : a.b;',
      errors: [{ messageId: 'allIdentical', data: { kind: 'ternary' } }],
    },
  ],
});
