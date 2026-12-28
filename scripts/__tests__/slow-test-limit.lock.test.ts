/**
 * A slow test file fails CI, and only there.
 *
 * @provenBy {"file":"scripts/lib/slow-test-limit.ts","find":"if (!recheck(paths)) process.exitCode = 1;","replace":""}
 * @provenBy {"file":"scripts/lib/slow-test-limit.ts","find":"ms > (slower[file] ?? limit)","replace":"ms > Infinity"}
 * @provenBy {"file":".github/workflows/quality-full.yml","find":"          SCRIPT_TESTS_MAX_MS: 5000","replace":""}
 * @provenBy {"file":"scripts/__tests__/vitest.config.mts","find":"        slowTestLimit(MAX_MS),","replace":""}
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { overLimit, SLOWER, slowTestLimit } from '../lib/slow-test-limit.ts';

const ROOT = resolve(__dirname, '../..');
const read = (file: string) => readFileSync(join(ROOT, file), 'utf8');
const timed = (file: string, duration: number) => ({
  moduleId: `/repo/scripts/__tests__/${file}`,
  diagnostic: () => ({ duration }),
});

describe('slow test limit', () => {
  const before = process.exitCode;
  afterEach(() => {
    process.exitCode = before;
    vi.restoreAllMocks();
  });

  it('fails the run and names the slow file', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    slowTestLimit(1000, true).onTestRunEnd([
      timed('fast.test.ts', 1000),
      timed('slow.test.ts', 1001),
    ]);
    const code = process.exitCode;
    process.exitCode = before;
    expect(code).toBe(1);
    expect(error).toHaveBeenCalledTimes(1);
    expect(error.mock.calls[0]?.[0]).toContain('slow.test.ts took 1001 ms');
  });

  it('times a slow file again alone, and lets that run decide', () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const modules = [timed('fast.test.ts', 5), timed('slow.test.ts', 1001)];
    const codes = [true, false].map((fast) => {
      const recheck = vi.fn(() => fast);
      process.exitCode = 0;
      slowTestLimit(1000, false, recheck).onTestRunEnd(modules);
      expect(recheck).toHaveBeenCalledExactlyOnceWith([
        '/repo/scripts/__tests__/slow.test.ts',
      ]);
      return process.exitCode;
    });
    process.exitCode = before;
    expect(codes).toEqual([0, 1]);
  });

  it('leaves a fast run alone', () => {
    slowTestLimit(1000).onTestRunEnd([timed('fast.test.ts', 5)]);
    expect(process.exitCode).toBe(before);
  });

  it('holds a listed file to its own number', () => {
    const times = [{ file: 'listed.test.ts', ms: 3000 }];
    expect(overLimit(times, 1000, { 'listed.test.ts': 3000 })).toEqual([]);
    expect(overLimit(times, 1000, { 'listed.test.ts': 2999 })).toHaveLength(1);
  });

  it('lists only files that exist', () => {
    for (const file of Object.keys(SLOWER))
      expect(existsSync(join(__dirname, file)), file).toBe(true);
  });

  it('is on for the script tests and off for the lock proofs', () => {
    const steps = read('.github/workflows/quality-full.yml').split(/\n {6}- /);
    const limited = steps.filter((step) =>
      /^ +SCRIPT_TESTS_MAX_MS: \d+$/m.test(step),
    );
    expect(limited).toHaveLength(1);
    expect(limited[0]).toContain('npm run --silent test:scripts');
    expect(read('scripts/__tests__/vitest.config.mts')).toMatch(
      /^ +slowTestLimit\(MAX_MS\),$/m,
    );
  });
});
