/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noConflictingConstraints } from './no-conflicting-constraints';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2024,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

ruleTester.run('no-conflicting-constraints', noConflictingConstraints, {
  valid: [
    {
      name: 'allows: <input minLength={2} maxLength={5} />;',
      code: '<input minLength={2} maxLength={5} />;',
    },
    {
      name: 'allows: <input type="number" min="1" max="1" />;',
      code: '<input type="number" min="1" max="1" />;',
    },
    {
      name: 'allows: <div minLength={9} maxLength={1} />;',
      code: '<div minLength={9} maxLength={1} />;',
    },
    {
      name: 'allows: <Input minLength={9} maxLength={1} />;',
      code: '<Input minLength={9} maxLength={1} />;',
    },
    { name: 'allows: <a.input />;', code: '<a.input />;' },
    {
      name: 'allows: <input {...p} minLength={9} maxLength={1} />;',
      code: '<input {...p} minLength={9} maxLength={1} />;',
    },
    {
      name: 'allows: <input type={t} minLength={9} maxLength={1} />;',
      code: '<input type={t} minLength={9} maxLength={1} />;',
    },
    {
      name: 'allows: <input type="date" min="9" max="1" />;',
      code: '<input type="date" min="9" max="1" />;',
    },
    {
      name: 'allows: <input type="checkbox" />;',
      code: '<input type="checkbox" />;',
    },
    {
      name: 'allows: <input minLength={n} maxLength={1} />;',
      code: '<input minLength={n} maxLength={1} />;',
    },
    {
      name: 'allows: <input minLength="-1" maxLength="-2" />;',
      code: '<input minLength="-1" maxLength="-2" />;',
    },
    {
      name: 'allows: <input maxLength={1} />;',
      code: '<input maxLength={1} />;',
    },
    {
      name: 'allows: <input minLength={3} />;',
      code: '<input minLength={3} />;',
    },
    {
      name: 'allows: <input minLength maxLength={1} />;',
      code: '<input minLength maxLength={1} />;',
    },
    {
      name: 'allows: <input minLength={} maxLength={1} />;',
      code: '<input minLength={} maxLength={1} />;',
    },
    {
      name: 'allows: <input type="number" min="a" max="1" />;',
      code: '<input type="number" min="a" max="1" />;',
    },
    {
      name: 'allows: <input minLength={<b />} maxLength={1} />;',
      code: '<input minLength={<b />} maxLength={1} />;',
    },
    {
      name: 'allows: <input minLength={9} minLength={1} maxLength={5} />;',
      code: '<input minLength={9} minLength={1} maxLength={5} />;',
    },
    {
      name: 'allows: <input type="number" min={true} max={1} />;',
      code: '<input type="number" min={true} max={1} />;',
    },
    {
      name: 'allows: <input type="number" min={n + 5} max={5} />;',
      code: '<input type="number" min={n + 5} max={5} />;',
    },
    {
      name: 'allows: <input type="number" min={1+1+1+1+1+1+1+1+1+1+1+1} max={5} />;',
      code: '<input type="number" min={1+1+1+1+1+1+1+1+1+1+1+1} max={5} />;',
    },
    {
      name: 'allows: <input type="number" min={5 + "5"} max={5} />;',
      code: '<input type="number" min={5 + "5"} max={5} />;',
    },
    {
      name: 'allows: <input type="number" min={5 % 9} max={1} />;',
      code: '<input type="number" min={5 % 9} max={1} />;',
    },
    {
      name: 'allows: let m = 10; <input type="number" min={t ? 10 : m} max={5} />;',
      code: 'let m = 10; <input type="number" min={t ? 10 : m} max={5} />;',
    },
  ],
  invalid: [
    ...[
      'const m = 5; <input type="number" min={m + 5} max={5} />;',
      '<input type="number" min={20 - 5} max={5} />;',
      '<input type="number" min={5 * 2} max={20 / 4} />;',
      '<input type="number" min={true ? 10 : m} max={5} />;',
      '<input type="number" min={false ? m : 10} max={5} />;',
    ].map((code) => ({ code, errors: [{ messageId: 'conflict' as const }] })),
    {
      name: 'reports: <input minLength={6} maxLength={5} />;',
      code: '<input minLength={6} maxLength={5} />;',
      errors: [{ messageId: 'conflict' }],
    },
    {
      name: 'reports: <textarea minLength="10" maxLength="2" />;',
      code: '<textarea minLength="10" maxLength="2" />;',
      errors: [{ messageId: 'conflict' }],
    },
    {
      name: 'reports: <input type="NUMBER" min={5} max={-1} />;',
      code: '<input type="NUMBER" min={5} max={-1} />;',
      errors: [{ messageId: 'conflict' }],
    },
    {
      name: 'reports: <input type="range" min="1.5e2" max=".5" />;',
      code: '<input type="range" min="1.5e2" max=".5" />;',
      errors: [{ messageId: 'conflict' }],
    },
    {
      name: 'reports: <input type="" minLength={2} maxLength={1} />;',
      code: '<input type="" minLength={2} maxLength={1} />;',
      errors: [{ messageId: 'conflict' }],
    },
    {
      name: 'reports: const n = 8; <input type="email" minLength={n} maxLength={4} />;',
      code: 'const n = 8; <input type="email" minLength={n} maxLength={4} />;',
      errors: [{ messageId: 'conflict' }],
    },
  ],
});
