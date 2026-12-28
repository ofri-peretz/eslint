import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import url from 'node:url';

const REPO_ROOT = path.resolve(
  path.dirname(url.fileURLToPath(import.meta.url)),
  '../..',
);
const SCRIPT = path.join(REPO_ROOT, 'scripts', 'ci-test-shard.mts');

/**
 * Coverage belongs to the daily codecov job. Most vitest configs switch it on,
 * so without the flag every pull request pays for instrumentation.
 *
 * @provenBy {"file":"scripts/ci-test-shard.mts","find":"...(wantCoverage ? [] : ['--coverage.enabled=false'])","replace":""}
 */
describe('coverage flag', () => {
  /** Run the real script with a fake `npx` that only prints its arguments. */
  function npxCalls(env: Record<string, string>): string[] {
    const bin = fs.mkdtempSync(path.join(os.tmpdir(), 'fake-npx-'));
    try {
      fs.writeFileSync(path.join(bin, 'npx'), '#!/bin/sh\necho "CALL $*"\n', {
        mode: 0o755,
      });
      const out = execFileSync('node', [SCRIPT, '1', '1', '--lane', 'web'], {
        cwd: REPO_ROOT,
        encoding: 'utf8',
        env: {
          ...process.env,
          CI_TEST_SHARD_ALL: '1',
          CI_TEST_SHARD_PLAN_ONLY: '',
          CI_TEST_SHARD_COVERAGE: '',
          ...env,
          PATH: `${bin}${path.delimiter}${process.env.PATH}`,
        },
      });
      return out.split('\n').filter((line) => line.startsWith('CALL '));
    } finally {
      fs.rmSync(bin, { recursive: true, force: true });
    }
  }

  it('is off for pull requests', () => {
    const calls = npxCalls({});
    expect(calls.length).toBeGreaterThan(0);
    for (const call of calls) {
      expect(call).toContain(' --coverage.enabled=false');
    }
  });

  it('stays on for the daily coverage job', () => {
    const calls = npxCalls({ CI_TEST_SHARD_COVERAGE: '1' });
    expect(calls.length).toBeGreaterThan(0);
    for (const call of calls) {
      expect(call).not.toContain('--coverage.enabled=false');
    }
  });
});
