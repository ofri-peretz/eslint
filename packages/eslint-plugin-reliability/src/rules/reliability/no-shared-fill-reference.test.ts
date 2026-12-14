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
