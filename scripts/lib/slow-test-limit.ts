/**
 * Fails a CI run of `scripts/__tests__` when one file's tests take too long.
 *
 * Turned on by SCRIPT_TESTS_MAX_MS, set on one workflow step. Not by `CI`:
 * `prove-locks.mts` runs the same config with CI=1 and reads any failure as
 * "the lock caught it", so a slow file there would fake a proof.
 */
import { basename } from 'node:path';

/** Files allowed more than the limit, in ms. Lower or delete entries; never add one. */
export const SLOWER: Readonly<Record<string, number>> = {};

export interface FileTime {
  file: string;
  ms: number;
}

export function overLimit(
  times: readonly FileTime[],
  limit: number,
  slower: Readonly<Record<string, number>> = SLOWER,
): string[] {
  return times
    .filter(({ file, ms }) => ms > (slower[file] ?? limit))
    .sort((a, b) => b.ms - a.ms)
    .map(
      ({ file, ms }) =>
        `${file} took ${Math.round(ms)} ms, limit ${slower[file] ?? limit} ms. ` +
        'Make it faster: start fewer processes, share one fixture, call the function directly.',
    );
}

interface TimedModule {
  moduleId: string;
  diagnostic(): { duration: number };
}

/** Vitest reporter. `duration` counts tests and hooks, not imports. */
export function slowTestLimit(limit: number) {
  return {
    onTestRunEnd(modules: readonly TimedModule[]): void {
      const slow = overLimit(
        modules.map((module) => ({
          file: basename(module.moduleId),
          ms: module.diagnostic().duration,
        })),
        limit,
      );
      for (const line of slow)
        console.error(`::error title=Slow test file::${line}`);
      if (slow.length > 0) process.exitCode = 1;
    },
  };
}
