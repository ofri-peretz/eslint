/**
 * Fails a CI run of `scripts/__tests__` when one file's tests take too long.
 *
 * Turned on by SCRIPT_TESTS_MAX_MS, set on one workflow step. Not by `CI`:
 * `prove-locks.mts` runs the same config with CI=1 and reads any failure as
 * "the lock caught it", so a slow file there would fake a proof.
 *
 * A file over the limit is timed again on its own, and only that run can fail.
 * Beside 200 others the same unchanged file took 2.5 s once and 6.2 s the next.
 */
import { spawnSync } from 'node:child_process';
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

/** Runs `files` one at a time with the same limit. True when none is over it. */
function fastAlone(files: readonly string[]): boolean {
  const { status } = spawnSync(
    process.execPath,
    [
      'node_modules/vitest/vitest.mjs',
      'run',
      '--config',
      'scripts/__tests__/vitest.config.mts',
      '--no-file-parallelism',
      ...files,
    ],
    { stdio: 'inherit', env: { ...process.env, SCRIPT_TESTS_ALONE: '1' } },
  );
  return status === 0;
}

/** Vitest reporter. `duration` counts tests and hooks, not imports. */
export function slowTestLimit(
  limit: number,
  alone = process.env.SCRIPT_TESTS_ALONE === '1',
  recheck = fastAlone,
) {
  return {
    onTestRunEnd(modules: readonly TimedModule[]): void {
      const times = modules.map((module) => ({
        path: module.moduleId,
        file: basename(module.moduleId),
        ms: module.diagnostic().duration,
      }));
      const slow = overLimit(times, limit);
      if (slow.length === 0) return;
      if (!alone) {
        console.log(`Over the limit, timing again alone:\n${slow.join('\n')}`);
        const paths = times
          .filter((time) => overLimit([time], limit).length > 0)
          .map(({ path }) => path);
        if (!recheck(paths)) process.exitCode = 1;
        return;
      }
      for (const line of slow)
        console.error(`::error title=Slow test file::${line}`);
      process.exitCode = 1;
    },
  };
}
