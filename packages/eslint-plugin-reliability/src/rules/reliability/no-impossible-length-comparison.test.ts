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
      {
        // @found real-source scan (adoption-campaign l782)
        name: 'FP: length field of an inline record type',
        code: 'function f(seg: { start: number; length: number }) { return seg.length === -1; }',
      },
      {
        // @found real-source scan (adoption-campaign l782)
        name: 'FP: length field of an interface',
        code: 'interface Seg { start: number; length: number } function f(seg: Seg) { if (seg.length < 0) {} }',
      },
      {
        name: 'length field of a type alias',
        code: 'type Seg = { start: number; length: number }; declare const s: Seg; if (s.length < 0) {}',
      },
      {
        name: 'size on a binding with no init',
        code: 'let m; if (m.size < 0) {}',
      },
      {
        name: 'size on new of a non-collection',
        code: 'const m = new Foo(); if (m.size < 0) {}',
      },
      {
        name: 'size on new of a namespaced Map',
        code: 'const m = new ns.Map(); if (m.size < 0) {}',
      },
      {
        name: 'typeof guard written reversed',
        code: "function f(x) { return 'number' === typeof x.length && x.length >= 0; }",
      },
      // False positives from the l740 adoption scans: a numeric `size` field.
      {
        name: 'FP: Number.isInteger-guarded size field (Saki-Panel)',
        // @found real-source scan (adoption-campaign l740, Saki-Panel)
        code: 'function f(snapshot) { if (!Number.isInteger(snapshot.size) || snapshot.size < 0) return; }',
      },
      {
        name: 'FP: file record size (file-viewer board.ts)',
        // @found real-source scan (adoption-campaign l740, file-viewer)
        code: 'function f(file, max) { if (file.size < 0 || file.size > max) return; }',
      },
      {
        name: 'FP: attachment size sentinel (file-viewer email.ts)',
        // @found real-source scan (adoption-campaign l740, file-viewer)
        code: "const label = (attachment) => attachment.size < 0 ? '-' : String(attachment.size);",
      },
      {
        name: 'FP: bubble point size (file-viewer chart-special)',
        // @found real-source scan (adoption-campaign l740, file-viewer)
        code: 'function f(point, o) { if (point.size < 0 && !o.show) return; }',
      },
      {
        name: 'FP: fs stats size (cordis)',
        // @found real-source scan (adoption-campaign l740, cordis)
        code: 'function f(stats) { return Number.isSafeInteger(stats.size) && stats.size >= 0; }',
      },
      {
        name: 'FP: typeof-guarded array-like length (nodus-research)',
        // @found real-source scan (adoption-campaign l740, nodus-research)
        code: "function isLen(value) { return typeof value.length === 'number' && value.length >= 0; }",
      },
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
        name: 'length of arguments',
        code: 'function f() { if (arguments.length < 0) {} }',
        errors: [{ messageId: 'impossible' }],
      },
      {
        name: 'record whose length has no type',
        code: 'function f(s: { a: number; length }) { if (s.length < 0) {} }',
        errors: [{ messageId: 'impossible' }],
      },
      {
        name: 'record without a length field',
        code: 'function f(s: { a: number; b: number }) { if (s.length < 0) {} }',
        errors: [{ messageId: 'impossible' }],
      },
      {
        name: 'record whose length is a string',
        code: 'function f(s: { a: number; length: string }) { if (s.length < 0) {} }',
        errors: [{ messageId: 'impossible' }],
      },
      {
        name: 'interface declared twice',
        code: 'interface S { a: number; length: number } interface S { f(): void } function g(s: S) { if (s.length < 0) {} }',
        errors: [{ messageId: 'impossible' }],
      },
      {
        name: 'parameter of a type that is not declared here',
        code: 'function f(s: Missing) { if (s.length < 0) {} }',
        errors: [{ messageId: 'impossible' }],
      },
      {
        name: 'array-like with length alone',
        code: 'function f(a: { length: number }) { if (a.length < 0) {} }',
        errors: [{ messageId: 'impossible' }],
      },
      {
        name: 'type with an index signature',
        code: 'function f(a: { length: number; [n: number]: string }) { if (a.length < 0) {} }',
        errors: [{ messageId: 'impossible' }],
      },
      {
        name: 'type with a method',
        code: 'interface Q { length: number; push(x: number): void } function f(q: Q) { if (q.length < 0) {} }',
        errors: [{ messageId: 'impossible' }],
      },
      {
        name: 'interface with a base type',
        code: 'interface Q extends Array<number> { length: number; tag: string } function f(q: Q) { if (q.length < 0) {} }',
        errors: [{ messageId: 'impossible' }],
      },
      {
        name: 'merged interface declarations',
        code: 'interface Q { length: number; a: 1 } interface Q { b: 1 } function f(q: Q) { if (q.length < 0) {} }',
        errors: [{ messageId: 'impossible' }],
      },
      {
        name: 'length that is not typed number',
        code: 'function f(q: { length: Count; tag: string }) { if (q.length < 0) {} }',
        errors: [{ messageId: 'impossible' }],
      },
      {
        name: 'imported record type',
        code: "import type { Seg } from './seg'; function f(s: Seg) { if (s.length < 0) {} }",
        errors: [{ messageId: 'impossible' }],
      },
      {
        name: 'array annotation',
        code: 'function f(a: string[]) { if (a.length < 0) {} }',
        errors: [{ messageId: 'impossible' }],
      },
      {
        name: 'record length that is not a plain identifier',
        code: 'function f(a: { s: string; length: number }) { if (a.s.length < 0) {} }',
        errors: [{ messageId: 'impossible' }],
      },
      {
        name: 'negated typeof guard proves nothing',
        code: "function f(x) { return typeof x.length !== 'number' && x.length >= 0; }",
        errors: [
          { messageId: 'impossible', data: { prop: 'length', result: 'true' } },
        ],
      },
      {
        name: 'typeof compared with another type',
        code: "function f(x) { return typeof x.length === 'string' && x.length >= 0; }",
        errors: [
          { messageId: 'impossible', data: { prop: 'length', result: 'true' } },
        ],
      },
      {
        name: 'sibling comparison in the && chain',
        code: 'if (a.length > 0 && a.length >= 0) {}',
        errors: [
          { messageId: 'impossible', data: { prop: 'length', result: 'true' } },
        ],
      },
      {
        name: 'sibling identifier in the && chain',
        code: 'if (ok && a.length >= 0) {}',
        errors: [
          { messageId: 'impossible', data: { prop: 'length', result: 'true' } },
        ],
      },
      {
        name: 'sibling plain call in the && chain',
        code: 'if (check(a.length) && a.length >= 0) {}',
        errors: [
          { messageId: 'impossible', data: { prop: 'length', result: 'true' } },
        ],
      },
      {
        name: 'sibling Number.isNaN is not a number guard',
        code: 'if (Number.isNaN(a.length) && a.length >= 0) {}',
        errors: [
          { messageId: 'impossible', data: { prop: 'length', result: 'true' } },
        ],
      },
      {
        name: 'sibling isInteger on another object',
        code: 'if (util.isInteger(a.length) && a.length >= 0) {}',
        errors: [
          { messageId: 'impossible', data: { prop: 'length', result: 'true' } },
        ],
      },
      {
        name: 'sibling Number.isInteger with two arguments',
        code: 'if (Number.isInteger(a.length, 2) && a.length >= 0) {}',
        errors: [
          { messageId: 'impossible', data: { prop: 'length', result: 'true' } },
        ],
      },
      {
        name: 'Number guard on another receiver',
        code: 'if (Number.isInteger(b.length) && a.length >= 0) {}',
        errors: [
          { messageId: 'impossible', data: { prop: 'length', result: 'true' } },
        ],
      },
      {
        name: 'typeof guard on another property',
        code: "if (typeof a.count === 'number' && a.length >= 0) {}",
        errors: [
          { messageId: 'impossible', data: { prop: 'length', result: 'true' } },
        ],
      },
      {
        name: 'size on a let annotated as a Map',
        code: 'let m: Map<string, number> = make(); if (m.size >= 0) {}',
        errors: [
          { messageId: 'impossible', data: { prop: 'size', result: 'true' } },
        ],
      },
      {
        name: 'size on a new Map binding',
        code: 'const m = new Map(); if (m.size < 0) {}',
        errors: [
          { messageId: 'impossible', data: { prop: 'size', result: 'false' } },
        ],
      },
      {
        name: 'size on a Set-annotated parameter',
        code: 'function f(s: Set<string>) { return s.size >= 0; }',
        errors: [
          { messageId: 'impossible', data: { prop: 'size', result: 'true' } },
        ],
      },
      {
        name: 'size on an inline new Set',
        code: 'if (new Set(xs).size < 0) {}',
        errors: [
          { messageId: 'impossible', data: { prop: 'size', result: 'false' } },
        ],
      },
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
