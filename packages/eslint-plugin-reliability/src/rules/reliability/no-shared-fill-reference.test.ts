/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noSharedFillReference } from './no-shared-fill-reference';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-shared-fill-reference', noSharedFillReference, {
  valid: [
    {
      name: 'path filled on the result of a call',
      code: 'makeContext().fill(new Path2D());',
    },
    {
      // @found real-source scan (adoption-campaign l783)
      name: 'FP: canvas context fills a path',
      code: "const path = new Path2D(); const ctx = canvas.getContext('2d'); ctx.fill(path);",
    },
    {
      name: 'asserted canvas context',
      code: "const ctx = canvas.getContext('2d')!; ctx.fill({});",
    },
    {
      name: 'chained canvas context',
      code: "canvas.getContext('2d').fill({});",
    },
    {
      name: 'path painted by an untyped context',
      code: 'function draw(ctx) { const path = new Path2D(); ctx.fill(path); }',
    },
    {
      name: 'path painted by a context field',
      code: 'this.ctx.fill(new Path2D());',
    },
    {
      // @found real-source scan (adoption-campaign l783)
      name: 'FP: static fill of a class in this file',
      code: 'class Arrays { static fill(a, v) {} } const arr = []; Arrays.fill(arr, 0);',
    },
    {
      name: 'svg.js paint on a chain from the import',
      code: "import { SVG } from '@svgdotjs/svg.js';\nSVG().rect(10, 10).fill({ color: 'red' });",
    },
    {
      name: 'svg.js paint through consts',
      code: "import { SVG } from '@svgdotjs/svg.js';\nconst draw = SVG().addTo('body'); const dot = draw.circle(10); dot.fill({ color: 'red' });",
    },
    {
      name: 'svg.js paint under the legacy package name',
      code: "const SVG = require('svg.js'); SVG('d').rect(1, 1).fill({ opacity: 0 });",
    },
    { name: 'primitive', code: 'new Array(3).fill(0);' },
    { name: 'function', code: 'new Array(3).fill(() => {});' },
    { name: 'regex literal', code: 'new Array(3).fill(/a/);' },
    { name: 'new RegExp', code: 'new Array(3).fill(new RegExp("a"));' },
    { name: 'unknown origin', code: 'new Array(3).fill(obj.value);' },
    {
      name: 'reassigned let',
      code: 'let x = {}; x = 1; new Array(3).fill(x);',
    },
    { name: 'optional call', code: 'arr?.fill({}); arr.fill?.({});' },
    { name: 'typed array', code: 'const b = new Uint8Array(8); b.fill({});' },
    {
      name: 'typed receiver',
      code: 'function f(v: Uint8Array) { v.fill({}); }',
    },
    {
      name: 'non-array return type',
      code: 'const restore = (): { fill(v: object): void } => t; restore().fill({});',
    },
    {
      name: 'receiver typed by an alias of a tuple-free object',
      code: 'type T = { fill(v: object): void }; declare const t: T; t.fill({});',
    },
    { name: 'const from new Set', code: 'const s = new Set(); s.fill({});' },
    {
      name: 'a Buffer filled with bytes',
      code: 'const b = Buffer.alloc(8); b.fill(new Uint8Array(v)); Buffer.from(x).fill(new Uint8Array(v));',
    },
    {
      name: 'a Buffer imported from node:buffer',
      code: "import { Buffer } from 'node:buffer'; Buffer.allocUnsafe(8).fill(new Uint8Array(v));",
    },
    {
      name: 'a typed array built in place',
      code: 'new Uint8Array(8).fill(new Uint8Array(v)); Uint8Array.from(x).fill(new Uint8Array(v)); Uint8Array.of(1, 2).fill(new Uint8Array(v));',
    },
    {
      name: 'the fill method of an object literal',
      code: 'const builders = { fill(p) { return p; } }; builders.fill([a, b]);',
    },
    {
      name: "prettier's builders.fill through require",
      code: "const { builders } = require('prettier').doc; builders.fill([a, b]);",
    },
    {
      name: "prettier's doc.builders.fill with a const array of parts",
      code: "import { doc } from 'prettier'; const parts = []; doc.builders.fill(parts);",
    },
    { name: 'no argument', code: 'new Array(3).fill();' },
    { name: 'spread argument', code: 'new Array(3).fill(...xs);' },
    {
      name: 'call through a function declaration typed non-array',
      code: 'function r(): Map<string, number> { return m; } r().fill({});',
    },
    { name: 'global identifier argument', code: 'new Array(3).fill(shared);' },
  ],
  invalid: [
    {
      name: 'object filled after a call that is not getContext',
      code: "surface.other('2d').fill({});",
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'object filled after a plain function call',
      code: "const a = make('2d'); a.fill({});",
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'object filled into a webgl context',
      code: "surface.getContext('webgl').fill({});",
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'object filled after getContext with a variable',
      code: 'surface.getContext(kind).fill({});',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'object filled after getContext with no argument',
      code: 'surface.getContext().fill({});',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'paths shared by a new array',
      code: 'new Array(3).fill(new Path2D());',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'paths shared by Array.from',
      code: 'Array.from({ length: 3 }).fill(new Path2D());',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'paths shared by an array const',
      code: 'const slots = Array(3); slots.fill(new Path2D());',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'paths shared by a literal',
      code: '[1, 2].fill(new Path2D());',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'a local class named Path2D',
      code: 'class Path2D {} grid.fill(new Path2D());',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'a webgl context lookalike',
      code: "const c = registry.getContext('grid'); c.fill({});",
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'static-looking call on an undeclared name',
      code: 'const arr = []; Arrays.fill(arr, 0);',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'a plain array in a file that imports svg.js',
      code: "import { SVG } from '@svgdotjs/svg.js';\nconst a = new Array(3); a.fill({});",
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'an unknown receiver in a file that imports svg.js',
      code: "import { SVG } from '@svgdotjs/svg.js';\nexport function g(el) { el.fill({ color: 'red' }); }",
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'an array filled with an array through svg.js',
      code: "import { SVG } from '@svgdotjs/svg.js';\nSVG().children().fill([]);",
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'a fill on a value from another module',
      code: "import { make } from 'grid'; make().fill({});",
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'empty array',
      code: 'const grid = new Array(3).fill([]);',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'object literal',
      code: 'const rows = Array(n).fill({ count: 0 });',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'new Map',
      code: 'new Array(4).fill(new Map());',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'class expression',
      code: 'new Array(2).fill(class {});',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'const holding an object',
      code: 'const o = {}; new Array(2).fill(o);',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'array-typed receiver',
      code: 'function f(v: object[]) { v.fill({}); }',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'alias to an array',
      code: 'type R = object[]; declare function r(): R; r().fill({});',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'reassigned function',
      code: 'let r = (): { fill(v: object): void } => t; r = other; r().fill({});',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'union containing an array',
      code: 'function f(v: object[] | null) { v.fill({}); }',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'readonly operator',
      code: 'function f(v: readonly object[]) { v.fill({}); }',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'tuple',
      code: 'function f(v: [object, object]) { v.fill({}); }',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'unknown',
      code: 'function f(v: unknown) { v.fill({}); }',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'const from a call',
      code: 'const a = make(); a.fill({});',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'an object filled into an imported value',
      code: "import { rows } from './state'; rows.fill({});",
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'a typed array shared by every slot of an array',
      code: 'new Array(3).fill(new Uint8Array(4));',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'Array.from builds an array, not bytes',
      code: 'Array.from({ length: 3 }).fill([]);',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'a local Buffer is not the Node one',
      code: 'const Buffer = { alloc: (n) => new Array(n) }; Buffer.alloc(3).fill([]);',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'a computed Buffer method is unknown',
      code: 'Buffer[method](3).fill([]);',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'a parameter may be an array',
      code: 'function f(buf) { buf.fill(new Uint8Array(4)); }',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'const holding new Array',
      code: 'const a = new Array(3); a.fill({});',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'exported array alias',
      code: 'export type Grid = number[][]; declare const g: Grid; g.fill([]);',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'Array<T> annotation',
      code: 'declare const a: Array<number[]>; a.fill([]);',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'undeclared receiver',
      code: 'grid.fill([]);',
      errors: [{ messageId: 'sharedReference' }],
    },
    {
      name: 'factory without a return type',
      code: 'const make = other; make().fill([]);',
      errors: [{ messageId: 'sharedReference' }],
    },
  ],
});
