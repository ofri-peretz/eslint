/**
 * @provenBy {"file":"package-lock.json","find":"\"version\": \"7.8.6\",","replace":"\"version\": \"6.0.0\","}
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Workspace lock — `package-lock.json` is installable with `npm ci`.
 *
 * Issue #1981: `package.json`'s `overrides` changed without a follow-up
 * `npm install`, so the lock's nested `minimatch` resolution for
 * `@verdaccio/package-filter` no longer matched its own declared range.
 * `npm ci` on a cold cache rejects that with `EUSAGE`; a lane with a warm
 * node_modules cache from a previous run never re-ran `npm ci` and stayed
 * green, so only the Node 22.13.0 lane (the one without a cache hit that
 * week) went red. A required check on every PR, not just a scheduled one,
 * so this drift is caught before it lands rather than after a cold-cache
 * lane happens to run.
 */
import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { resolve, join } from 'node:path';

const REPO_ROOT = resolve(__dirname, '../..');

describe('package-lock.json', () => {
  it('is in sync with package.json (`npm ci --dry-run` accepts it)', () => {
    const result = spawnSync(
      process.execPath,
      [
        join(REPO_ROOT, 'node_modules/tsx/dist/cli.mjs'),
        join(REPO_ROOT, 'scripts/check-lockfile-sync.ts'),
      ],
      { cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 },
    );

    expect(result.status, result.stdout + result.stderr).toBe(0);
  });
});
