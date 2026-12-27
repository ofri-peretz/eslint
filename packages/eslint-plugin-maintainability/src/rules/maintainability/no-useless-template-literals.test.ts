/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import * as path from 'node:path';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUselessTemplateLiterals } from './no-useless-template-literals';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const useless = { messageId: 'uselessInterpolation' as const };

ruleTester.run('no-useless-template-literals', noUselessTemplateLiterals, {
  valid: [
    { name: 'allows a template with no interpolation', code: 'const a = `b`;' },
    { name: 'allows interpolating a variable', code: 'const a = `${b}`;' },
    {
      name: 'allows interpolating a negated variable',
      code: 'const a = `${-b}`;',
    },
    { name: 'allows interpolating a logical not', code: 'const a = `${!1}`;' },
    {
      name: 'allows interpolating a unary plus on a string',
      code: 'const a = `${+"1"}`;',
    },
    {
      name: 'allows interpolating a unary plus on a bigint',
      code: 'const a = `${+1n}`;',
    },
    {
      name: 'allows interpolating undefined',
      code: 'const a = `${undefined}`;',
    },
    {
      name: 'allows interpolating a regular expression',
      code: 'const a = `${/re/}`;',
    },
    {
      name: 'allows a nested template that has its own variable',
      code: 'const a = `${`x${y}`}`;',
    },
    {
      name: 'allows a literal interpolated into a tagged template',
      code: "const a = tag`${'b'}`;",
    },
    {
      name: 'silent: const t = `${value}` as const;',
      code: 'const t = `${value}` as const;',
    },
  ],
  invalid: [
    {
      name: 'reports: const t = `${value}`;',
      code: 'const t = `${value}`;',
      filename: 'a.js',
      errors: [{ messageId: 'useString' }],
    },
    {
      name: 'reports an interpolated string literal',
      code: "const a = `${'b'}`;",
      errors: [useless],
    },
    {
      name: 'reports each interpolated number, boolean and null literal',
      code: 'const a = `x ${1} ${true} ${null}`;',
      errors: [useless, useless, useless],
    },
    {
      name: 'reports each interpolated signed number and bigint literal',
      code: 'const a = `${-1}${+2}${-3n}`;',
      errors: [useless, useless, useless],
    },
    {
      name: 'reports a nested template with no interpolation',
      code: 'const a = `x${`y`}`;',
      errors: [useless],
    },
  ],
});

RuleTester.it = (title, run) => it(title, run, 120_000);

new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      projectService: { allowDefaultProject: ['*.ts*'] },
      tsconfigRootDir: path.resolve(__dirname, '../../../'),
    },
  },
}).run(
  'no-useless-template-literals with type information',
  noUselessTemplateLiterals,
  {
    valid: [
      {
        name: 'silent: a number is expected, so a string would not fit',
        code: 'declare function g(n: number): void; declare const s: string; g(`${s}`);',
      },
    ],
    invalid: [
      {
        name: 'reports: a string is expected',
        code: 'declare const n: number; const s: string = `${n}`;',
        errors: [{ messageId: 'useString' }],
      },
      {
        name: 'reports: nothing is expected',
        code: 'declare const n: number; const t = `${n}`;',
        errors: [{ messageId: 'useString' }],
      },
    ],
  },
);
