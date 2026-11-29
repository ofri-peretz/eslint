/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import { Linter } from 'eslint';
import parser from '@typescript-eslint/parser';
import { describe, expect, it } from 'vitest';
import { noTimingUnsafeCompare } from './index';

/**
 * Found linting a 34,000-line test file of a large open-source backend: the
 * rule threw `RangeError: Maximum call stack size exceeded`, which aborts the
 * whole ESLint run rather than skipping one file. `someNode` walked the AST
 * with `stack.push(...value)`, and `Program.tokens` holds one entry per token,
 * so a spread of it passes hundreds of thousands of arguments, past the
 * engine's limit.
 *
 * The inputs are synthesised and shaped only by size: no fixture is copied.
 */
const lint = (code: string, filename: string) =>
  new Linter({ configType: 'flat' }).verify(
    code,
    [
      {
        files: ['**/*.ts', '**/*.tsx'],
        languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
        plugins: {
          t: { rules: { 'no-timing-unsafe-compare': noTimingUnsafeCompare } },
        },
        rules: { 't/no-timing-unsafe-compare': 'error' },
      },
    ],
    filename,
  );

describe('no-timing-unsafe-compare on a file far larger than any hand-written one', () => {
  it('lints a module of 60,000 statements (300,000+ tokens) without throwing', () => {
    const code = Array.from(
      { length: 60_000 },
      (_, index) => `const value${index} = call(${index});`,
    ).join('\n');
    const messages = lint(code, 'big.service.ts');
    expect(messages.filter((message) => message.fatal)).toEqual([]);
  });

  it('lints one array literal of 200,000 elements without throwing', () => {
    const code = `export const table = [${Array.from({ length: 200_000 }, (_, index) => index).join(',')}];`;
    const messages = lint(code, 'big.service.ts');
    expect(messages.filter((message) => message.fatal)).toEqual([]);
  });

  it('still reports the comparison it exists for at the bottom of a huge file', () => {
    const filler = Array.from(
      { length: 60_000 },
      (_, index) => `const value${index} = call(${index});`,
    ).join('\n');
    const code = `${filler}\nexport const check = (req: { headers: { authorization: string } }) => req.headers.authorization === process.env.API_SECRET;`;
    const messages = lint(code, 'big.service.ts');
    expect(messages.some((message) => message.fatal)).toBe(false);
    expect(messages.map((message) => message.ruleId)).toContain(
      't/no-timing-unsafe-compare',
    );
  });
});
