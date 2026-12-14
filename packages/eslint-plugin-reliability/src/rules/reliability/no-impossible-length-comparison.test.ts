/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noImpossibleLengthComparison } from './no-impossible-length-comparison';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run(
  'no-impossible-length-comparison',
  noImpossibleLengthComparison,
  {
    valid: [
      { name: 'expression bound', code: 'if (a.length < x - 1) {}' },
      {
        name: 'optional chain in parentheses',
        code: 'if ((a?.items).length >= 0) {}',
      },
      {
        name: 'optional call deeper in the receiver',
        code: 'if ((a?.b).getArray().length < 0) {}',
      },
      { name: 'asserted this', code: 'if ((this as Foo).length < 0) {}' },
      {
        name: 'super receiver',
        code: 'class A extends B { m() { return super.size < 0; } }',
      },
      {
        name: 'object literal binding',
        code: 'const o = {length: -1}; if (o.length < 0) {}',
      },
      {
        name: 'object literal with a getter',
        code: 'const o = {get size() { return -1; }}; if (o.size < 0) {}',
      },
      {
        name: 'object literal behind an assertion',
        code: 'const o = {length: -1} as Foo; if (o.length < 0) {}',
      },
      {
        name: 'dimension beside width',
        code: 'if (d.width && d.length < 0) {}',
      },
      {
        name: 'dimension beside height, nested',
        code: 'if ((d.height && d.size === -1) || x) {}',
      },
      {
        name: 'shadowed Number',
        code: 'const Number = {X: -1}; if (a.length < Number.X) {}',
      },
      {
        name: 'computed non-literal key',
        code: 'if (a.length < Number[k]) {}',
      },
      {
        name: 'non-numeric global property',
        code: 'if (a.length < Number.name) {}',
      },
      { name: 'unknown namespace', code: 'if (a.length < Foo.X) {}' },
      { name: 'member on a call', code: 'if (a.length < f().X) {}' },
      { name: 'let binding', code: 'let neg = -1; if (a.length === neg) {}' },
      {
        name: 'parameter binding',
        code: 'function f(neg) { return a.length === neg; }',
      },
      {
        name: 'self-referential const',
        code: 'const z = -z; if (a.length < z) {}',
      },
      {
        name: 'infinite bound',
        code: 'if (a.length < -Number.POSITIVE_INFINITY) {}',
      },
      { name: 'NaN bound', code: 'if (a.length === NaN) {}' },
      { name: 'string literal', code: 'if (a.length < "0") {}' },
      { name: 'logical other than unary sign', code: 'if (a.length < !0) {}' },
      { name: 'empty check', code: 'if (a.length === 0) {}' },
      { name: 'non-empty check', code: 'if (a.length > 0) {}' },
      { name: 'less than one', code: 'if (a.length < 1) {}' },
      { name: 'this.size may be custom', code: 'if (this.size < 0) {}' },
      { name: 'optional chain', code: 'if (a?.length < 0) {}' },
      { name: 'computed variable key', code: 'if (a[k] < 0) {}' },
      {
        name: 'computed width is a shape check',
        code: 'if (d["width"] && d.length < 0) {}',
      },
      { name: 'other property', code: 'if (a.count < 0) {}' },
      { name: 'non-literal', code: 'if (a.length < n) {}' },
      { name: 'equal to a positive', code: 'if (a.length === 3) {}' },
      { name: 'arithmetic operator', code: 'const n = a.length + -1;' },
      { name: 'negated non-literal', code: 'if (a.length < -n) {}' },
      { name: 'not-equal a positive', code: 'if (a.length !== 2) {}' },
      { name: 'greater than or equal one', code: 'if (a.length >= 1) {}' },
      { name: 'less or equal zero', code: 'if (a.length <= 0) {}' },
      { name: 'greater than zero', code: 'if (a.length > 0) {}' },
      { name: 'loose equal positive', code: 'if (a.length == 1) {}' },
      { name: 'loose not equal positive', code: 'if (a.length != 1) {}' },
    ],
    invalid: [
      {
        name: 'width beside an || group is not a shape check',
        code: 'if (d.width && (d.length < 0 || fallback)) {}',
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
      {
        name: 'negative EPSILON',
        code: 'if (array.length < -Number.EPSILON) {}',
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
      {
        name: 'computed Number constant',
        code: 'if (array.length < Number["MIN_SAFE_INTEGER"]) {}',
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
      {
        name: 'negated Math constant',
        code: 'if (array.length > -Math["PI"]) {}',
        errors: [
          { messageId: 'impossible', data: { prop: 'length', result: 'true' } },
        ],
      },
      {
        name: 'const negative one',
        code: 'const negativeOne = -1; if (array.length === negativeOne) {}',
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
      {
        name: 'non-null length',
        code: 'if (array.length! < 0) {}',
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
      {
        name: 'asserted length',
        code: 'if ((array.length as number) < 0) {}',
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
      {
        name: 'satisfies length',
        code: 'if ((array.length satisfies number) === -1) {}',
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
      {
        name: 'angle-bracket assertion',
        code: 'if (<number>array.length < 0) {}',
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
      {
        name: 'call in the receiver',
        code: 'if (f().items.length < 0) {}',
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
      {
        name: 'array literal binding',
        code: 'const o = []; if (o.length < 0) {}',
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
      {
        name: 'declared without initialiser',
        code: 'let o; if (o.length < 0) {}',
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
      {
        name: 'width on another object',
        code: 'if (d.width && e.length < 0) {}',
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
      {
        name: 'logical beside a non-member',
        code: 'if (x && d.length < 0) {}',
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
      {
        name: 'computed length',
        code: "if (a['length'] < 0) {}",
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
      {
        name: 'another property beside it',
        code: 'if (d.count && d.length < 0) {}',
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
      {
        name: 'less than zero',
        code: 'if (a.length < 0) {}',
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
      {
        name: 'greater or equal zero',
        code: 'if (s.size >= 0) {}',
        errors: [
          { messageId: 'impossible', data: { prop: 'size', result: 'true' } },
        ],
      },
      {
        name: 'less or equal negative',
        code: 'if (a.length <= -1) {}',
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
      {
        name: 'greater than negative',
        code: 'if (a.length > -1) {}',
        errors: [
          { messageId: 'impossible', data: { prop: 'length', result: 'true' } },
        ],
      },
      {
        name: 'strict equal negative',
        code: 'if (a.length === -1) {}',
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
      {
        name: 'loose equal negative',
        code: 'if (a.length == -1) {}',
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
      {
        name: 'strict not equal negative',
        code: 'if (a.length !== -2) {}',
        errors: [
          { messageId: 'impossible', data: { prop: 'length', result: 'true' } },
        ],
      },
      {
        name: 'loose not equal negative',
        code: 'if (a.length != -2) {}',
        errors: [
          { messageId: 'impossible', data: { prop: 'length', result: 'true' } },
        ],
      },
      {
        name: 'length on the right',
        code: 'if (0 > a.length) {}',
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
      {
        name: 'equality on the right',
        code: 'if (-1 === a.length) {}',
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
      {
        name: 'unary plus zero',
        code: 'if (a.length < +0) {}',
        errors: [
          {
            messageId: 'impossible',
            data: { prop: 'length', result: 'false' },
          },
        ],
      },
    ],
  },
);
