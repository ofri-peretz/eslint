/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUselessSwitchCase } from './no-useless-switch-case';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const useless = (output: string | null) => ({
  messageId: 'uselessCase' as const,
  suggestions:
    output === null ? [] : [{ messageId: 'removeCase' as const, output }],
});

ruleTester.run('no-useless-switch-case', noUselessSwitchCase, {
  valid: [
    {
      name: 'allows cases with their own bodies before default',
      code: 'switch (x) { case 1: a(); break; default: b(); }',
    },
    {
      name: 'allows stacked cases that share a body apart from default',
      code: 'switch (x) { case 1: case 2: a(); break; default: b(); }',
    },
    {
      name: 'allows a single empty case without default',
      code: 'switch (x) { case 1: }',
    },
    {
      name: 'allows an empty default on its own',
      code: 'switch (x) { default: }',
    },
    {
      name: 'allows an empty case stacked above a default that is not last',
      code: 'switch (x) { case 1: default: break; case 2: a(); }',
    },
    {
      name: 'allows an explicit null case in a TypeScript file',
      code: 'switch (x) { case null: default: b(); }',
      filename: 'a.ts',
    },
    {
      name: 'allows an explicit undefined case in a TSX file',
      code: 'switch (x) { case undefined: default: b(); }',
      filename: 'a.tsx',
    },
    {
      name: 'silent: switch (x) { case 1: run(); break; default: stop(); }',
      code: 'switch (x) { case 1: run(); break; default: stop(); }',
    },
  ],
  invalid: [
    {
      name: 'reports without a suggestion: switch (x) { case f(): default: b(); }',
      code: 'switch (x) { case f(): default: b(); }',
      errors: [useless(null)],
    },
    {
      name: 'reports without a suggestion: switch (x) { case a[i++]: default: b(); }',
      code: 'switch (x) { case a[i++]: default: b(); }',
      errors: [useless(null)],
    },
    {
      name: 'reports without a suggestion: switch (x) { case delete a.b: default: b(); }',
      code: 'switch (x) { case delete a.b: default: b(); }',
      errors: [useless(null)],
    },
    {
      name: 'reports without a suggestion: switch (x) { case `a${b}`: default: b(); }',
      code: 'switch (x) { case `a${b}`: default: b(); }',
      errors: [useless(null)],
    },
    {
      name: 'reports: switch (x) { case f(): default: run(); }',
      code: 'switch (x) { case f(): default: run(); }',
      errors: [{ messageId: 'uselessCase' }],
    },
    {
      name: 'reports an empty literal case above default and suggests removing it',
      code: 'switch (x) { case 1: default: b(); }',
      errors: [useless('switch (x) {  default: b(); }')],
    },
    {
      name: 'reports a null case above default in a JavaScript file',
      code: 'switch (x) { case null: default: b(); }',
      filename: 'a.js',
      errors: [useless('switch (x) {  default: b(); }')],
    },
    {
      name: 'reports a member expression case with an empty block above default',
      code: 'switch (x) { case a.b: {} default: b(); }',
      errors: [useless('switch (x) {  default: b(); }')],
    },
    {
      name: 'reports a negative number case with an empty statement above default',
      code: 'switch (x) { case -1: ; default: b(); }',
      errors: [useless('switch (x) {  default: b(); }')],
    },
    {
      name: 'reports a template case and keeps its comment in the suggestion',
      code: 'switch (x) { case `a`: /* why */ default: b(); }',
      errors: [useless('switch (x) {  /* why */ default: b(); }')],
    },
    {
      name: 'reports without a suggestion when the case block holds a comment',
      code: 'switch (x) { case 1: { /* why */ } default: b(); }',
      errors: [useless(null)],
    },
  ],
});
