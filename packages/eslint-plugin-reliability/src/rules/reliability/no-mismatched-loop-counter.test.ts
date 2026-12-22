/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import * as espree from 'espree';

import { noMismatchedLoopCounter } from './no-mismatched-loop-counter';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-mismatched-loop-counter', noMismatchedLoopCounter, {
  valid: [
    {
      name: 'the tested variable is stepped inside the body',
      code: `for (let i = 0; i < n; j++) { i += 2; }`,
    },
    {
      name: 'the tested variable is incremented inside a nested block',
      code: `for (let i = 0; i < n; j++) { if (a) { i++; } }`,
    },
    {
      name: 'the tested object is advanced by a call in the body',
      code: `for (let k = 0; it.hasNext; k++) { it.next(); }`,
    },
    {
      name: 'a parser that publishes no visitor keys is read as having no children',
      code: `for (i = 0; 1 < 2; j++) {}`,
      languageOptions: {
        parser: {
          parseForESLint: (code: string, options: object) => ({
            ast: espree.parse(code, options),
            visitorKeys: {},
          }),
        },
        ecmaVersion: 2022,
      },
    },
    { name: 'the usual loop', code: `for (i = 0; i < 3; i++) {}` },
    {
      name: 'a ring walk steps the tested name inside the assignment',
      code: `for (i = 0, j = n - 1; i < n; j = i++) {}`,
    },
    {
      name: 'a compiled loop steps the tested name by a pre-increment',
      code: `for (j = 0; j < n; i = ++j) {}`,
    },
    { name: 'compound step', code: `for (i = 0; i < 3; i += 1) {}` },
    {
      name: 'tested name is one of several updated',
      code: `for (i = 0; i < 3; j++, i++) {}`,
    },
    {
      name: 'a bare call updates nothing known',
      code: `for (i = 0; i < 3; update()) {}`,
    },
    {
      name: 'the counter is a call argument',
      code: `for (i = 0; condition(i); i++) {}`,
    },
    {
      name: 'same object root',
      code: `for (i = 0; x.y.condition(); x.y.update()) {}`,
    },
    {
      name: 'sibling members of one root',
      code: `for (i = 0; x.y.condition(); x.z.update()) {}`,
    },
    { name: 'this member', code: `for (i = 0; this.i < 3; this.i++) {}` },
    {
      name: 'argument of a member call',
      code: `for (i = 0; x.y.condition(i); i++) {}`,
    },
    {
      name: 'computed key is tested',
      code: `for (i = 0; x.y.condition[i]; i++) {}`,
    },
    { name: 'walking a list', code: `for (i = 0; x.y < 3; x = x.next) {}` },
    {
      name: 'destructured update of a tested name',
      code: `for (i = 0; x < 3; {x} = obj) {}`,
    },
    {
      name: 'renamed destructuring',
      code: `for (i = 0; x < 3; {y: x} = obj) {}`,
    },
    {
      name: 'destructuring with a default',
      code: `for (i = 0; x < 3; {y: x = 42} = obj) {}`,
    },
    { name: 'array destructuring', code: `for (i = 0; x < 3; [x] = obj) {}` },
    {
      name: 'array destructuring with holes, a rest and a default',
      code: `for (i = 0; x < 3; [, ...x] = obj) {}`,
    },
    { name: 'no update', code: `for (i = 0; i < 3; ) {}` },
    { name: 'no test', code: `for (i = 0; ; i++) {}` },
    { name: 'a test that names nothing', code: `for (;true; i++) {}` },
    {
      name: 'an update that touches nothing known',
      code: `for (i = 0; i < 3; 0) {}`,
    },
    { name: 'a call-rooted update', code: `for (i = 0; i < 3; make().n++) {}` },
    {
      name: 'a call-rooted tested chain still names its arguments',
      code: `for (i = 0; make(i).n < 3; i++) {}`,
    },
    {
      name: 'a this with a computed key',
      code: `for (i = 0; this[k] < 3; this[k]++) {}`,
    },
    {
      name: 'a test inside a nested expression',
      code: `for (i = 0; ok && (i < 3 || (i, 0)); i++) {}`,
    },
  ],
  invalid: [
    {
      name: 'a nested increment of a name the test never checks',
      code: `for (i = 0; i < n; j = k++) {}`,
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'i, n', updated: 'j, k' },
        },
      ],
    },
    {
      name: 'reading the tested name does not step it',
      code: `for (i = 0; i < 3; j = i + 1) {}`,
      errors: [{ messageId: 'mismatchedLoopCounter' }],
    },
    {
      name: 'the body changes only names the test never checks',
      code: `for (let i = 0; i < n; j++) { k++; }`,
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'i, n', updated: 'j' },
        },
      ],
    },
    {
      name: 'a parser with no visitor keys still reaches the body walk',
      code: `for (i = 0; i; j++) {}`,
      languageOptions: {
        parser: {
          parseForESLint: (code: string, options: object) => ({
            ast: espree.parse(code, options),
            visitorKeys: {},
          }),
        },
      },
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'i', updated: 'j' },
        },
      ],
    },
    {
      name: 'a quoted member on this',
      code: `for (i = 0; this['i'] < 3; this.j++) {}`,
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'this.i', updated: 'this.j' },
        },
      ],
    },
    {
      name: 'reports for (i = 0; i < 3; j++) {}',
      code: `for (i = 0; i < 3; j++) {}`,
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'i', updated: 'j' },
        },
      ],
    },
    {
      name: 'reports for (i = 0; i < 3; j += 1) {}',
      code: `for (i = 0; i < 3; j += 1) {}`,
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'i', updated: 'j' },
        },
      ],
    },
    {
      name: 'reports for (i = 0; i < 3 && j < 4; k++) {}',
      code: `for (i = 0; i < 3 && j < 4; k++) {}`,
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'i, j', updated: 'k' },
        },
      ],
    },
    {
      name: 'reports for (i = 0; condition(); i++) {}',
      code: `for (i = 0; condition(); i++) {}`,
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'condition', updated: 'i' },
        },
      ],
    },
    {
      name: 'reports for (i = 0; x.y.condition(); z.y.update()) {}',
      code: `for (i = 0; x.y.condition(); z.y.update()) {}`,
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'x', updated: 'z' },
        },
      ],
    },
    {
      name: 'reports for (i = 0; this.i < 3; this.j++) {}',
      code: `for (i = 0; this.i < 3; this.j++) {}`,
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'this.i', updated: 'this.j' },
        },
      ],
    },
    {
      name: 'reports for (i = 0; i < 3; j = -i) {}',
      code: `for (i = 0; i < 3; j = -i) {}`,
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'i', updated: 'j' },
        },
      ],
    },
    {
      name: 'reports for (i = 0; i < 3; {x} = obj) {}',
      code: `for (i = 0; i < 3; {x} = obj) {}`,
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'i', updated: 'x' },
        },
      ],
    },
    {
      name: 'reports for (i = 0; i < 3; {y: x} = obj) {}',
      code: `for (i = 0; i < 3; {y: x} = obj) {}`,
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'i', updated: 'x' },
        },
      ],
    },
    {
      name: 'reports for (i = 0; i < 3; {y: x = 42} = obj) {}',
      code: `for (i = 0; i < 3; {y: x = 42} = obj) {}`,
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'i', updated: 'x' },
        },
      ],
    },
    {
      name: 'reports for (i = 0; i < 3; {x = 42} = obj) {}',
      code: `for (i = 0; i < 3; {x = 42} = obj) {}`,
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'i', updated: 'x' },
        },
      ],
    },
    {
      name: 'reports for (i = 0; i < 3; [x] = obj) {}',
      code: `for (i = 0; i < 3; [x] = obj) {}`,
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'i', updated: 'x' },
        },
      ],
    },
    {
      name: 'reports for (i = 0; i < 3; [, ...x] = obj) {}',
      code: `for (i = 0; i < 3; [, ...x] = obj) {}`,
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'i', updated: 'x' },
        },
      ],
    },
    {
      name: 'reports for (i = 0; i < 3; {...x} = obj) {}',
      code: `for (i = 0; i < 3; {...x} = obj) {}`,
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'i', updated: 'x' },
        },
      ],
    },
    {
      name: 'reports for (i = 0; i < n; j--, k++) {}',
      code: `for (i = 0; i < n; j--, k++) {}`,
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'i, n', updated: 'j, k' },
        },
      ],
    },
    {
      name: 'reports for (i = 0; this[k] < 3; this.j++) {}',
      code: `for (i = 0; this[k] < 3; this.j++) {}`,
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'k, this', updated: 'this.j' },
        },
      ],
    },
    {
      name: 'reports for (i = 0; a[b] < 3; c.d++) {}',
      code: `for (i = 0; a[b] < 3; c.d++) {}`,
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'b, a', updated: 'c' },
        },
      ],
    },
    {
      name: 'reports for (i = 0; make().n < 3; j++) {}',
      code: `for (i = 0; make().n < 3; j++) {}`,
      errors: [
        {
          messageId: 'mismatchedLoopCounter',
          data: { tested: 'make', updated: 'j' },
        },
      ],
    },
  ],
});
