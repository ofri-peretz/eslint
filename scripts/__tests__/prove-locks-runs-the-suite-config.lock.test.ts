/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * The lock prover must run a lock the way `npm run test:scripts` runs it.
 *
 * It used the root config until 2026-12-22. That one has no alias from a plugin to its
 * source, so a lock that imports plugins got their dist, missing or stale: it was red with
 * nothing broken, and the prover read that as "proven" whatever the mutation did.
 *
 * @provenBy {"file":"scripts/prove-locks.mts","find":"'--config', CONFIG,","replace":""}
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(__dirname, '../..');
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

describe('prove-locks', () => {
  it('passes the config that test:scripts names', () => {
    const { scripts } = JSON.parse(read('package.json')) as {
      scripts: Record<string, string>;
    };
    const config = scripts['test:scripts'].match(/--config (\S+)/)?.[1];
    expect(config).toBe('scripts/__tests__/vitest.config.mts');

    const prover = read('scripts/prove-locks.mts');
    expect(prover).toContain(
      `const CONFIG = path.join(LOCK_DIR, '${path.basename(config ?? '')}');`,
    );
    expect(prover).toMatch(/\[\s*VITEST,[^\]]*'--config',\s*CONFIG,/);
  });
});
