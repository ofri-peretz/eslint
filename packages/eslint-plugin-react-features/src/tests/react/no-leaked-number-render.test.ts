/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import path from 'node:path';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noLeakedNumberRender } from '../../rules/react/no-leaked-number-render';

// The first case builds the TypeScript program.
const TIMEOUT = 120_000;
RuleTester.afterAll = afterAll;
RuleTester.it = (text, run) => it(text, run, TIMEOUT);
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      ecmaFeatures: { jsx: true },
      tsconfigRootDir: path.resolve(__dirname, '../../..'),
      projectService: {
        allowDefaultProject: ['src/*.tsx'],
        defaultProject: 'tsconfig.json',
      },
    },
  },
});
const filename = 'src/case.tsx';

const untyped = new RuleTester({
  languageOptions: { parser, parserOptions: { ecmaFeatures: { jsx: true } } },
});

const RN = "import { View } from 'react-native';\n";
const error = (output: string) => ({
  messageId: 'leakedValue' as const,
  suggestions: [{ messageId: 'toBoolean' as const, output }],
});

ruleTester.run('no-leaked-number-render', noLeakedNumberRender, {
  valid: [
    {
      name: 'accepts a boolean condition',
      filename,
      code: 'declare const ok: boolean; const a = <div>{ok && <b />}</div>;',
    },
    {
      name: 'accepts a comparison of a number',
      filename,
      code: 'declare const n: number; const a = <div>{n > 0 && <b />}</div>;',
    },
    {
      name: 'accepts a string on the web, where an empty string renders nothing',
      filename,
      code: 'declare const s: string; const a = <div>{s && <b />}</div>;',
    },
    {
      name: 'accepts an optional number, a union, as the original does',
      filename,
      code: 'declare const n: number | undefined; const a = <div>{n && <b />}</div>;',
    },
    {
      name: 'ignores a number on the right of &&',
      filename,
      code: 'declare const ok: boolean; declare const n: number; const a = <div>{ok && n}</div>;',
    },
    {
      name: 'ignores || in JSX',
      filename,
      code: 'declare const n: number; const a = <div>{n || <b />}</div>;',
    },
    {
      name: 'ignores a JSX expression that is not logical',
      filename,
      code: 'declare const n: number; const a = <div>{n}</div>;',
    },
    {
      name: 'ignores && outside JSX',
      filename,
      code: 'declare const n: number; const a = n && 1;',
    },
    {
      name: 'does not treat a require of another module as React Native',
      filename,
      code: "declare const s: string; require('react'); const a = <div>{s && <b />}</div>;",
    },
    {
      name: 'does not treat an import of another module as React Native',
      filename,
      code: "import 'react'; declare const s: string; const a = <div>{s && <b />}</div>;",
    },
    {
      name: 'accepts a boolean in a React Native file',
      filename,
      code: `${RN}declare const ok: boolean; const a = <View>{ok && <View />}</View>;`,
    },
  ],
  invalid: [
    {
      name: 'reports a number that would render 0',
      filename,
      code: 'declare const n: number; const a = <div>{n && <b />}</div>;',
      errors: [
        error(
          'declare const n: number; const a = <div>{!!(n) && <b />}</div>;',
        ),
      ],
    },
    {
      name: 'reports an array length',
      filename,
      code: 'declare const l: string[]; const a = <div>{l.length && <b />}</div>;',
      errors: [
        error(
          'declare const l: string[]; const a = <div>{!!(l.length) && <b />}</div>;',
        ),
      ],
    },
    {
      name: 'reports a bigint',
      filename,
      code: 'declare const n: bigint; const a = <div>{n && <b />}</div>;',
      errors: [
        error(
          'declare const n: bigint; const a = <div>{!!(n) && <b />}</div>;',
        ),
      ],
    },
    {
      name: 'reports a number inside an attribute expression',
      filename,
      code: 'declare const n: number; const a = <div title={n && "x"} />;',
      errors: [
        error(
          'declare const n: number; const a = <div title={!!(n) && "x"} />;',
        ),
      ],
    },
    {
      name: 'replaces the parentheses around the reported operand',
      filename,
      code: 'declare const n: number; const a = <div>{(n) && <b />}</div>;',
      errors: [
        error(
          'declare const n: number; const a = <div>{!!(n) && <b />}</div>;',
        ),
      ],
    },
    {
      name: 'checks every operand of a nested condition',
      filename,
      code: 'declare const ok: boolean; declare const n: number; const a = <div>{(ok || n) && <b />}</div>;',
      errors: [
        error(
          'declare const ok: boolean; declare const n: number; const a = <div>{(ok || !!(n)) && <b />}</div>;',
        ),
      ],
    },
    {
      name: 'reports a string in a file that imports react-native',
      filename,
      code: `${RN}declare const s: string; const a = <View>{s && <View />}</View>;`,
      errors: [
        error(
          `${RN}declare const s: string; const a = <View>{!!(s) && <View />}</View>;`,
        ),
      ],
    },
    {
      name: 'reports a String object in a file that requires react-native',
      filename,
      code: "require('react-native'); declare const s: String; const a = <div>{s && <b />}</div>;",
      errors: [
        error(
          "require('react-native'); declare const s: String; const a = <div>{!!(s) && <b />}</div>;",
        ),
      ],
    },
  ],
});

untyped.run(
  'no-leaked-number-render without type information',
  noLeakedNumberRender,
  {
    valid: [
      {
        name: 'stays silent when types are not available',
        code: 'const a = <div>{0 && <b />}</div>;',
      },
    ],
    invalid: [],
  },
);
