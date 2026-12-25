/**
 * Lock: `scripts/side-by-side.ts` runs every command it is given and fails when
 * any of them does. Twenty checks of the `oxlint (fast pass)` job report
 * through it, so a lost exit code would turn all of them green.
 *
 *   npx vitest run --config scripts/__tests__/vitest.config.mts scripts/__tests__/side-by-side.lock.test.ts
 *
 * @provenBy {"file":"scripts/side-by-side.ts","find":"finish(code === 0,","replace":"finish(true,"}
 * @provenBy {"file":"scripts/side-by-side.ts","find":"if (commands.length === 0) {","replace":"if (false) {"}
 */
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const SCRIPT = resolve(import.meta.dirname, '..', 'side-by-side.ts');
const run = (input: string) =>
  spawnSync(process.execPath, [SCRIPT], {
    input,
    encoding: 'utf8',
    env: { ...process.env, GITHUB_STEP_SUMMARY: '' },
  });

describe('side-by-side.ts', () => {
  it('passes when every command passes', () => {
    const { status, stdout } = run('echo one\n# a note\n\necho two\n');
    expect(status).toBe(0);
    expect(stdout).toContain('2 of 2 passed');
  });

  it('fails when one fails, and still runs and names the rest', () => {
    const { status, stdout } = run('echo why >&2; exit 3\necho after\n');
    expect(status).toBe(1);
    expect(stdout).toContain('why');
    expect(stdout).toContain('after');
    expect(stdout).toContain('failed: echo why >&2; exit 3');
  });

  it('fails when a command is killed', () => {
    expect(run('kill -9 $$\n').status).toBe(1);
  });

  it('fails when it is given nothing to run', () => {
    expect(run('\n# only a note\n').status).toBe(1);
  });
});
