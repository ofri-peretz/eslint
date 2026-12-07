/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import { Linter } from 'eslint';
import { describe, expect, it } from 'vitest';
import { exportsLast } from '../rules/exports-last';

/**
 * The rule took the last non-export statement with `Math.max(...nonExportIndices)`, one index per statement; a module past the engine argument limit threw a RangeError that aborts the whole ESLint run.
 *
 * The input is synthesised and shaped only by size. It is parsed by ESLint's default parser
 * (espree): the rule reads only the ESTree statement list, and espree parses this input about 4x
 * faster than @typescript-eslint/parser (386 ms vs 1,421 ms locally), which kept the test past
 * its 30 s timeout under coverage on a loaded CI runner (65 s on 2026-12-06).
 */
const lint = (code: string) =>
  new Linter({ configType: 'flat' }).verify(
    code,
    [
      {
        files: ['**/*.js'],
        languageOptions: { ecmaVersion: 2022, sourceType: 'module' },
        plugins: { t: { rules: { r: exportsLast } } },
        rules: { 't/r': 'error' },
      },
    ],
    'module.js',
  );

describe('exports-last on an input far larger than any hand-written one', () => {
  it('checks a module of 200,000 statements without throwing', () => {
    // Empty statements: the bug needs one array entry per statement, not
    // statements that are costly to parse. 200,000 is past V8's spread
    // limit (about 130,000 arguments), and the file lints in about 3 s
    // without coverage. #1976 verified this with
    // `--coverage.enabled=false`, so it never measured the case that
    // actually matters: v8 coverage instrumentation on this many
    // statements took 65 s in the scheduled Codecov run (#1969), still
    // past the suite's 30 s default. The size must stay past the spread
    // limit, so the fix is a per-test timeout, not a smaller input.
    const code = ';\n'.repeat(200_000) + 'export const last = 1;';
    const messages = lint(code);
    expect(messages.filter((message) => message.fatal)).toEqual([]);
  }, 120_000);
});
