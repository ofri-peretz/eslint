#!/usr/bin/env tsx

/**
 * check-lockfile-sync.ts
 *
 * Fails closed when `package-lock.json` has drifted from `package.json` —
 * the exact condition `npm ci` rejects with `EUSAGE` on a cold install.
 *
 * Issue #1981: `@verdaccio/package-filter`'s pinned `minimatch: "11.0.3"`
 * dependency entry no longer matched the lock's own nested resolution
 * (`11.0.10`), after `package.json`'s `overrides` changed without a
 * `npm install` to re-resolve the lock. Every lane whose `npm ci` ran with a
 * cold cache failed; lanes with a warm node_modules cache from a previous run
 * never re-ran `npm ci` and so never noticed.
 *
 * Reinventing npm's resolver (walking `node_modules/.../<dep>` nesting by
 * hand) gets `overrides` wrong — overrides deliberately make a nested
 * resolution violate the dependency's own declared range, which is correct,
 * not drift. `npm ci --dry-run` is npm's own authority on whether the lock is
 * installable, so this shells out to it instead of re-deriving the algorithm.
 *
 * Wired into `npm run quality` and scripts/__tests__/lockfile-sync.lock.test.ts.
 */

import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const REPO_ROOT = join(fileURLToPath(import.meta.url), '..', '..');

// Without `--ignore-scripts` even a dry run fires `preinstall` and `prepare`,
// which judge this checkout's node_modules and git hooks, not the lock file.
const result = spawnSync(
  'npm',
  ['ci', '--dry-run', '--ignore-scripts', '--no-audit', '--no-fund'],
  {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  },
);

const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;

if (result.status !== 0) {
  console.error(
    '✖ package-lock.json is out of sync with package.json — `npm ci` refuses it:\n',
  );
  console.error(output.trim());
  console.error(
    '\nRun `npm install` to resync the lock file, then commit the result.',
  );
  process.exit(1);
}

console.log('✓ package-lock.json is in sync — `npm ci --dry-run` accepts it');
