/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import { Linter } from 'eslint';
import parser from '@typescript-eslint/parser';
import { describe, expect, it } from 'vitest';
import { exportsLast } from '../rules/exports-last';

/**
 * The rule took the last non-export statement with `Math.max(...nonExportIndices)`, one index per statement; a module past the engine argument limit threw a RangeError that aborts the whole ESLint run.
 *
 * The input is synthesised and shaped only by size.
 */
const lint = (code: string) =>
  new Linter({ configType: 'flat' }).verify(
    code,
    [
      {
        files: ['**/*.ts'],
        languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
        plugins: { t: { rules: { r: exportsLast } } },
        rules: { 't/r': 'error' },
      },
    ],
    'module.ts',
  );

describe('exports-last on an input far larger than any hand-written one', () => {
  it('checks a module of 200,000 statements without throwing', () => {
    const statements = Array.from(
      { length: 200_000 },
      (_, i) => 'const v' + i + ' = ' + i + ';',
    );
    const code = statements.join('\n') + '\nexport const last = 1;';
    const messages = lint(code);
    expect(messages.filter((message) => message.fatal)).toEqual([]);
  });
});
