/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noGeneratedJsxKey } from '../../rules/react/no-generated-jsx-key';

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

ruleTester.run('no-generated-jsx-key', noGeneratedJsxKey, {
  valid: [
    { name: 'accepts a key from the data', code: '<li key={item.id} />;' },
    { name: 'accepts a literal key', code: '<li key="a" />;' },
    { name: 'accepts a key without a value', code: '<li key />;' },
    { name: 'ignores other attributes', code: '<li id={Math.random()} />;' },
    {
      name: 'accepts a template built from the data',
      code: '<li key={`r-${item.id}`} />;',
    },
    {
      name: 'accepts a concatenation of data',
      code: '<li key={"r" + item.id} />;',
    },
    {
      name: 'accepts a string method on a random number, as the original does',
      code: '<li key={Math.random().toString(36).slice(2)} />;',
    },
    {
      name: 'accepts a random number passed to another function, as the original does',
      code: '<li key={Math.floor(Math.random() * 10)} />;',
    },
    {
      name: 'accepts toString on data',
      code: '<li key={item.id.toString()} />;',
    },
    { name: 'accepts String on data', code: '<li key={String(item.id)} />;' },
    { name: 'accepts String with no argument', code: '<li key={String()} />;' },
    {
      name: 'ignores a shadowed String',
      code: 'const String = f; <li key={String(Date.now())} />;',
    },
    {
      name: 'ignores a shadowed Math',
      code: 'const Math = seeded; <li key={Math.random()} />;',
    },
    {
      name: 'ignores now on another object',
      code: '<li key={clock.now()} />;',
    },
    { name: 'ignores a plain function call', code: '<li key={uid()} />;' },
    { name: 'ignores an empty expression', code: '<li key={/* none */} />;' },
  ],
  invalid: [
    {
      name: 'reports Math.random()',
      code: '<li key={Math.random()} />;',
      errors: [{ messageId: 'generatedKey' as const }],
    },
    {
      name: 'reports Date.now() outside a list',
      code: '<div key={Date.now()} />;',
      errors: [{ messageId: 'generatedKey' as const }],
    },
    {
      name: 'reports a computed member spelling',
      code: "<li key={Math['random']()} />;",
      errors: [{ messageId: 'generatedKey' as const }],
    },
    {
      name: 'reports a template with a generated part',
      code: '<li key={`r-${Date.now()}`} />;',
      errors: [{ messageId: 'generatedKey' as const }],
    },
    {
      name: 'reports a concatenation with a generated part',
      code: '<li key={"r" + item.id + Math.random()} />;',
      errors: [{ messageId: 'generatedKey' as const }],
    },
    {
      name: 'reports toString on a generated value',
      code: '<li key={Math.random().toString(36)} />;',
      errors: [{ messageId: 'generatedKey' as const }],
    },
    {
      name: 'reports String of a generated value',
      code: '<li key={String(Date.now())} />;',
      errors: [{ messageId: 'generatedKey' as const }],
    },
  ],
});
