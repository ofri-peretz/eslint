/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noArraySortForMinMax } from './no-array-sort-for-min-max';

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

const typed = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      projectService: { allowDefaultProject: ['*.ts'] },
      tsconfigRootDir: import.meta.dirname,
    },
  },
});

ruleTester.run('no-array-sort-for-min-max', noArraySortForMinMax, {
  valid: [
    {
      name: 'a missing receiver reached through an optional call chain may be undefined',
      code: 'foo?.bar().sort((a, b) => a - b)[0];',
    },
    {
      name: 'a parameter annotated as a union including a BigInt array is not numbers',
      code: 'function f(v: number[] | BigInt64Array) { return v.sort((a, b) => a - b)[0]; }',
    },
    {
      name: 'a BigInt typed array built by a static method is not numbers',
      code: 'BigInt64Array.from(x).sort((a, b) => a - b)[0];',
    },
    {
      name: 'a newly constructed BigInt typed array is not numbers',
      code: 'const v = new BigUint64Array(3); v.toSorted((a, b) => a - b)[0];',
    },
    {
      name: 'allows: a.sort((x, y) => x - y)[1];',
      code: 'a.sort((x, y) => x - y)[1];',
    },
    { name: 'allows: a.sort()[0];', code: 'a.sort()[0];' },
    {
      name: 'allows: a.sort((x, y) => x - y)[0] = 1;',
      code: 'a.sort((x, y) => x - y)[0] = 1;',
    },
    {
      name: 'allows: a.sort((x, y) => x - y)[0]++;',
      code: 'a.sort((x, y) => x - y)[0]++;',
    },
    {
      name: 'allows: delete a.sort((x, y) => x - y)[0];',
      code: 'delete a.sort((x, y) => x - y)[0];',
    },
    {
      name: 'allows: for (a.sort((x, y) => x - y)[0] of b);',
      code: 'for (a.sort((x, y) => x - y)[0] of b);',
    },
    {
      name: 'allows: a.sort((x, y) => x - y)?.[0];',
      code: 'a.sort((x, y) => x - y)?.[0];',
    },
    {
      name: 'allows: a.sort((x, y) => x - y).at(1);',
      code: 'a.sort((x, y) => x - y).at(1);',
    },
    {
      name: 'allows: a.sort((x, y) => x - y).at();',
      code: 'a.sort((x, y) => x - y).at();',
    },
    {
      name: 'allows: a.sort((x, y) => x - y).at?.(0);',
      code: 'a.sort((x, y) => x - y).at?.(0);',
    },
    {
      name: 'allows: a.sort?.((x, y) => x - y)[0];',
      code: 'a.sort?.((x, y) => x - y)[0];',
    },
    {
      name: 'allows: a.filter((x, y) => x - y)[0];',
      code: 'a.filter((x, y) => x - y)[0];',
    },
    { name: 'allows: a.sort(compare)[0];', code: 'a.sort(compare)[0];' },
    {
      name: 'allows: a.sort(async (x, y) => x - y)[0];',
      code: 'a.sort(async (x, y) => x - y)[0];',
    },
    {
      name: 'allows: a.sort(function* (x, y) { return x - y; })[0];',
      code: 'a.sort(function* (x, y) { return x - y; })[0];',
    },
    { name: 'allows: a.sort((x) => x)[0];', code: 'a.sort((x) => x)[0];' },
    {
      name: 'allows: a.sort(([x], y) => x - y)[0];',
      code: 'a.sort(([x], y) => x - y)[0];',
    },
    {
      name: 'allows: a.sort((x, x2) => x - x)[0];',
      code: 'a.sort((x, x2) => x - x)[0];',
    },
    {
      name: 'allows: a.sort((x, y) => x + y)[0];',
      code: 'a.sort((x, y) => x + y)[0];',
    },
    {
      name: 'allows: a.sort((x, y) => x.n - y.n)[0];',
      code: 'a.sort((x, y) => x.n - y.n)[0];',
    },
    {
      name: 'allows: a.sort((x, y) => x - z)[0];',
      code: 'a.sort((x, y) => x - z)[0];',
    },
    {
      name: 'allows: a.sort((x, y) => { log(x); return x - y; })[0];',
      code: 'a.sort((x, y) => { log(x); return x - y; })[0];',
    },
    {
      name: 'allows: a.sort((x, y) => { x - y; })[0];',
      code: 'a.sort((x, y) => { x - y; })[0];',
    },
    {
      name: 'allows: a.sort((x: string, y: string) => x - y)[0];',
      code: 'a.sort((x: string, y: string) => x - y)[0];',
    },
    {
      name: 'allows: const a = ["1", "2"]; a.toSorted((x, y) => x - y)[0];',
      code: 'const a = ["1", "2"]; a.toSorted((x, y) => x - y)[0];',
    },
    {
      name: 'allows: const o = {}; o.sort((x, y) => x - y)[0];',
      code: 'const o = {}; o.sort((x, y) => x - y)[0];',
    },
    {
      name: 'allows: const a = [3, 1]; a.sort((x, y) => x - y)[0]; use(a);',
      code: 'const a = [3, 1]; a.sort((x, y) => x - y)[0]; use(a);',
    },
    { name: 'allows: at(0);', code: 'at(0);' },
    {
      name: 'allows: a.sort((x, y) => x - y)["b"];',
      code: 'a.sort((x, y) => x - y)["b"];',
    },
  ],
  invalid: [
    {
      name: 'the result of an ordinary method call can be spread into Math.min',
      code: 'foo.bar().sort((a, b) => a - b)[0];',
      errors: [{ messageId: 'sortForExtreme' }],
    },
    {
      name: 'a number array parameter is reported',
      code: 'function f(v: number[]) { return v.sort((a, b) => a - b)[0]; }',
      errors: [{ messageId: 'sortForExtreme' }],
    },
    {
      name: 'an array from Array.from is reported',
      code: 'Array.from(x).sort((a, b) => a - b)[0];',
      errors: [{ messageId: 'sortForExtreme' }],
    },
    {
      name: 'reports: a.sort((x, y) => x - y)[0];',
      code: 'a.sort((x, y) => x - y)[0];',
      errors: [{ messageId: 'sortForExtreme' }],
    },
    {
      name: 'reports: a.toSorted((x, y) => y - x)[0];',
      code: 'a.toSorted((x, y) => y - x)[0];',
      errors: [{ messageId: 'sortForExtreme' }],
    },
    {
      name: 'reports: a["sort"]((x, y) => x - y).at(-1);',
      code: 'a["sort"]((x, y) => x - y).at(-1);',
      errors: [{ messageId: 'sortForExtreme' }],
    },
    {
      name: 'reports: a.sort((x, y) => { return x - y; }).at(0);',
      code: 'a.sort((x, y) => { return x - y; }).at(0);',
      errors: [{ messageId: 'sortForExtreme' }],
    },
    {
      name: 'reports: a.sort(function (x, y) { return x - y; })[0];',
      code: 'a.sort(function (x, y) { return x - y; })[0];',
      errors: [{ messageId: 'sortForExtreme' }],
    },
    {
      name: 'reports: this.items.sort((x, y) => x - y)[0];',
      code: 'this.items.sort((x, y) => x - y)[0];',
      errors: [{ messageId: 'sortForExtreme' }],
    },
    {
      name: 'reports: [3, , 1].sort((x, y) => (x - y) as number)[0];',
      code: '[3, , 1].sort((x, y) => (x - y) as number)[0];',
      errors: [{ messageId: 'sortForExtreme' }],
    },
    {
      name: 'reports: const a = [3, 1]; a.toSorted((x, y) => x - y)[0]; use(a);',
      code: 'const a = [3, 1]; a.toSorted((x, y) => x - y)[0]; use(a);',
      errors: [{ messageId: 'sortForExtreme' }],
    },
  ],
});

typed.run('no-array-sort-for-min-max (typed)', noArraySortForMinMax, {
  valid: [
    {
      name: 'allows: declare const a: string[]; a.sort((x: any, y: any) => x - y)[0];',
      code: 'declare const a: string[]; a.sort((x: any, y: any) => x - y)[0];',
      filename: 'file.ts',
    },
  ],
  invalid: [
    {
      name: 'reports: declare const a: number[]; a.sort((x, y) => x - y)[0];',
      code: 'declare const a: number[]; a.sort((x, y) => x - y)[0];',
      filename: 'file.ts',
      errors: [{ messageId: 'sortForExtreme' }],
    },
    {
      name: 'reports: declare const a: (1 | 2)[]; a.sort((x, y) => x - y)[0];',
      code: 'declare const a: (1 | 2)[]; a.sort((x, y) => x - y)[0];',
      filename: 'file.ts',
      errors: [{ messageId: 'sortForExtreme' }],
    },
    {
      name: 'reports: declare const a: any[]; a.sort((x, y) => x - y)[0];',
      code: 'declare const a: any[]; a.sort((x, y) => x - y)[0];',
      filename: 'file.ts',
      errors: [{ messageId: 'sortForExtreme' }],
    },
    {
      name: 'reports: declare const a: any; a.sort((x: number, y: number) => x - y)[0];',
      code: 'declare const a: any; a.sort((x: number, y: number) => x - y)[0];',
      filename: 'file.ts',
      errors: [{ messageId: 'sortForExtreme' }],
    },
  ],
});
