/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * A loader made by `createRequire` is Node's `require` whatever the file calls it.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferEventTarget } from '../rules/prefer-event-target';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('prefer-event-target loader name', preferEventTarget, {
  valid: [
    {
      name: 'a local function of any name is not a module loader',
      code: "const load = (id) => ({}); const { EventEmitter } = load('events');",
    },
    {
      name: 'an undeclared function other than require is not a loader',
      code: "const { EventEmitter } = load('events');",
    },
  ],
  invalid: [
    {
      name: 'destructured from a createRequire loader with another name',
      code: "import { createRequire } from 'node:module'; const load = createRequire(import.meta.url); const { EventEmitter } = load('events');",
      errors: [{ messageId: 'preferEventTarget' }],
    },
    {
      name: 'read off a createRequire loader with another name',
      code: "import { createRequire } from 'node:module'; const load = createRequire(import.meta.url); const E = load('node:events').EventEmitter;",
      errors: [{ messageId: 'preferEventTarget' }],
    },
  ],
});
