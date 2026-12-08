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
/**
 * 100,000 one-statement lines of `0;` hold 200,000 tokens, past V8's spread
 * limit (about 130,000 arguments). They parse in a fraction of the time that
 * 60,000 declarations took (~9 s each locally), which ran past the 30 s
 * timeout under coverage in CI.
 */
const filler = () => '0;\n'.repeat(100_000);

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

// These three ran in 40 s, 30 s and 25 s under v8 coverage instrumentation in
// the scheduled Codecov run (#1969) — past the suite's 30 s default, the same
// overhead the sibling fixture hit (eslint-plugin-import-next, #1976). The
// size must stay past V8's spread limit, so the fix is a per-test timeout,
// not a smaller input.
describe('no-timing-unsafe-compare on a file far larger than any hand-written one', () => {
  it('lints a module of 100,000 statements (200,000 tokens) without throwing', () => {
    const messages = lint(filler(), 'big.service.ts');
    expect(messages.filter((message) => message.fatal)).toEqual([]);
  }, 120_000);

  it('lints one array literal of 200,000 elements without throwing', () => {
    const code = `export const table = [${Array.from({ length: 200_000 }, (_, index) => index).join(',')}];`;
    const messages = lint(code, 'big.service.ts');
    expect(messages.filter((message) => message.fatal)).toEqual([]);
  }, 120_000);

  it('still reports the comparison it exists for at the bottom of a huge file', () => {
    const code = `${filler()}export const check = (req: { headers: { authorization: string } }) => req.headers.authorization === process.env.API_SECRET;`;
    const messages = lint(code, 'big.service.ts');
    expect(messages.some((message) => message.fatal)).toBe(false);
    expect(messages.map((message) => message.ruleId)).toContain(
      't/no-timing-unsafe-compare',
    );
  }, 120_000);
});
