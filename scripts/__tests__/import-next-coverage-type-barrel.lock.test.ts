/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Regression lock — scheduled coverage upload failing (issue #1969).
 *
 * `eslint-plugin-import-next#test:coverage` failed on every scheduled run.
 * The cause: `src/types/index.ts` is a pure type-only barrel (only
 * `import type` / `export type`) that erases to an empty JS module, so v8
 * reports it as 0/0/0/0 — zero covered of zero coverable — which the
 * package's 100% threshold reads as a failure rather than as vacuously met.
 *
 * Every sibling package that ships the same kind of barrel (`secure-coding`,
 * `mongodb-security`, `react-a11y`, `reliability`, …) already excludes
 * `src/types/**` from its coverage config. This package's
 * `vitest.config.mts` was the one missing that exclude.
 *
 * Both checks must hold for the fix to be correct: the barrel must stay
 * type-only (otherwise excluding it would hide real, uncovered runtime
 * code), and the config must exclude it.
 *
 * @provenBy {"file":"packages/eslint-plugin-import-next/vitest.config.mts","find":"'**\/*.test.ts', 'src/types/**'],","replace":"'**\/*.test.ts'],"}
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const PKG_ROOT = resolve(__dirname, '../../packages/eslint-plugin-import-next');

describe('eslint-plugin-import-next coverage config', () => {
  it('src/types/index.ts has no runtime (non-type) imports or exports', () => {
    const barrel = readFileSync(
      resolve(PKG_ROOT, 'src/types/index.ts'),
      'utf8',
    );
    const runtimeStatements = barrel
      .split('\n')
      .filter((line) => /^\s*(import|export)\s/.test(line))
      .filter((line) => !/^\s*(import type|export type)\b/.test(line));

    expect(
      runtimeStatements,
      'src/types/index.ts now has runtime exports — it is no longer safe to ' +
        'exclude from coverage; drop the exclude below and cover it for real.',
    ).toEqual([]);
  });

  it('excludes the type-only barrel from its coverage threshold', () => {
    const config = readFileSync(resolve(PKG_ROOT, 'vitest.config.mts'), 'utf8');
    const excludeBlock = /coverage:\s*\{[\s\S]*?exclude:\s*\[([\s\S]*?)\]/.exec(
      config,
    );

    expect(
      excludeBlock,
      'no coverage.exclude array found in vitest.config.mts',
    ).not.toBeNull();
    expect(excludeBlock![1]).toContain('src/types/**');
  });
});
