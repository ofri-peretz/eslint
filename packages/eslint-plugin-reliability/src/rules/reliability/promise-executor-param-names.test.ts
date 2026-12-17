/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { promiseExecutorParamNames } from './promise-executor-param-names';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('promise-executor-param-names', promiseExecutorParamNames, {
  valid: [
    {
      name: 'allows the canonical resolve and reject names',
      code: 'new Promise(function(resolve, reject) {})',
    },
    {
      name: 'allows an underscore-prefixed unused reject',
      code: 'new Promise(function(resolve, _reject) {})',
    },
    {
      name: 'allows an underscore-prefixed unused resolve',
      code: 'new Promise(function(_resolve, reject) {})',
    },
    {
      name: 'allows both parameters underscore-prefixed',
      code: 'new Promise(function(_resolve, _reject) {})',
    },
    {
      name: 'allows a lone resolve parameter',
      code: 'new Promise(function(resolve) {})',
    },
    {
      name: 'allows a lone underscore-prefixed resolve parameter',
      code: 'new Promise(function(_resolve) {})',
    },
    {
      name: 'allows an arrow executor with a lone resolve',
      code: 'new Promise(resolve => {})',
    },
    {
      name: 'allows an arrow executor with resolve and reject',
      code: 'new Promise((resolve, reject) => {})',
    },
    {
      name: 'allows an executor with no parameters',
      code: 'new Promise(() => {})',
    },
    {
      name: 'ignores constructors that are not Promise',
      code: 'new NonPromise()',
    },
    { name: 'executor by reference', code: 'new Promise(executor)' },
    { name: 'destructured parameter', code: 'new Promise(({ a }, [b]) => {})' },
    { name: 'default parameter', code: 'new Promise((a = 1) => {})' },
    { name: 'extra argument', code: 'new Promise((a, b) => {}, x)' },
    { name: 'member callee', code: 'new ns.Promise((a, b) => {})' },
    {
      name: 'typed parameters',
      code: 'new Promise<void>((resolve: () => void, reject) => {})',
    },
  ],
  invalid: [
    {
      name: 'swapped',
      code: 'new Promise(function(reject, resolve) {})',
      errors: [{ messageId: 'resolveName' }, { messageId: 'rejectName' }],
    },
    {
      name: 'bad reject',
      code: 'new Promise(function(resolve, rej) {})',
      errors: [{ messageId: 'rejectName' }],
    },
    {
      name: 'bad resolve, single parameter',
      code: 'new Promise(yes => {})',
      errors: [{ messageId: 'resolveName' }],
    },
    {
      name: 'both bad',
      code: 'new Promise((yes, no) => {})',
      errors: [{ messageId: 'resolveName' }, { messageId: 'rejectName' }],
    },
  ],
});
