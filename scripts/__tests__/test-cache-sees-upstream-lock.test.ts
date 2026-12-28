/**
 * Lock: a change to an upstream package must invalidate its dependents' tests.
 *
 * `turbo.json` declared `test.dependsOn: []`. A plugin's test hash therefore
 * covered only that plugin's own files, so editing `@interlace/eslint-devkit`
 * left every dependent plugin's test task a cache HIT — turbo replayed the
 * previous run's stdout and reported success without executing anything.
 *
 * Two mechanisms, and the second undid the first: `scripts/ci-test-shard.mts`
 * correctly computes the dependent closure and SELECTS those plugins to run,
 * and turbo then skipped them. Observed on a real shard: `8 cache hits, 0
 * executions` — a job that reported success having run no tests, while the
 * same shard takes ~80s when the work is actually done.
 *
 * Proven before the fix by editing `packages/eslint-devkit/src/index.ts` and
 * seeing the dependent's hash stay at `617b80a88f5b0023`.
 *
 * This test asserts the BEHAVIOUR, not the config line: it reads the task hash
 * turbo would use, perturbs an upstream source file, and requires the hash to
 * move. `--dry=json` computes hashes without executing, so this costs a couple
 * of seconds and never runs a suite.
 *
 * Run from the repo root:
 *   npx vitest run scripts/__tests__/test-cache-sees-upstream-lock.test.ts
 *
 * @provenBy {"file":"turbo.json","find":"\"docs#test\": {\n      \"dependsOn\": [\"@interlace/ui#build\", \"^transit\"]","replace":"\"docs#test\": {\n      \"dependsOn\": [\"@interlace/ui#build\"]"}
 */

import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** A plugin that depends on the devkit, and the upstream file we perturb. */
const DEPENDENT = 'eslint-plugin-jwt-security';
const UPSTREAM = join(ROOT, 'packages', 'eslint-devkit', 'src', 'index.ts');

interface Task {
  taskId: string;
  hash: string;
}

/** The tasks `turbo run test` plans for `pkg`, without running anything. */
async function plan(pkg: string): Promise<Task[]> {
  const { stdout } = await promisify(execFile)(
    join(ROOT, 'node_modules', '.bin', 'turbo'),
    ['run', 'test', `--filter=${pkg}`, '--dry=json'],
    {
      cwd: ROOT,
      encoding: 'utf8',
      // The docs plan lists every upstream package: over node's 1 MB default.
      maxBuffer: 64 * 1024 * 1024,
    },
  );
  return (JSON.parse(stdout) as { tasks: Task[] }).tasks;
}

/** The hash turbo would use for `<pkg>#test`. */
function testHash(pkg: string, tasks: Task[]): string {
  const task = tasks.find((t) => t.taskId === `${pkg}#test`);
  expect(task, `no \`${pkg}#test\` task in the turbo plan`).toBeDefined();
  return (task as Task).hash;
}

/** Read by docs' tests, and not a turbo global dependency as the devkit is. */
const DOCS_UPSTREAM = join(
  ROOT,
  'packages/eslint-plugin-secure-coding/src/index.ts',
);

const original = readFileSync(UPSTREAM, 'utf8');
const docsOriginal = readFileSync(DOCS_UPSTREAM, 'utf8');
afterAll(() => {
  writeFileSync(UPSTREAM, original);
  writeFileSync(DOCS_UPSTREAM, docsOriginal);
});

// Turbo takes seconds to plan, so plans of the same tree run side by side. The
// two edits stay apart: the devkit is a global dependency, so editing it moves
// the docs hash too and would hide a missing `^transit`.
let before: { dependent: Task[]; docs: Task[] };
let afterDocsUpstream: { dependent: Task[]; docs: Task[] };
let afterDevkit: Task[];
const plans = async () => {
  const [dependent, docs] = await Promise.all([plan(DEPENDENT), plan('docs')]);
  return { dependent, docs };
};
beforeAll(async () => {
  before = await plans();
  writeFileSync(DOCS_UPSTREAM, `${docsOriginal}\n// probe\n`);
  afterDocsUpstream = await plans();
  writeFileSync(DOCS_UPSTREAM, docsOriginal);
  writeFileSync(UPSTREAM, `${original}\n// turbo-cache-invalidation probe\n`);
  afterDevkit = await plan(DEPENDENT);
  writeFileSync(UPSTREAM, original);
}, 60_000);

describe('the test cache sees upstream changes', () => {
  it('moves a dependent plugin’s test hash when the devkit source changes', () => {
    const hash = testHash(DEPENDENT, before.dependent);
    expect(
      testHash(DEPENDENT, afterDevkit),
      `Editing packages/eslint-devkit/src/index.ts left ${DEPENDENT}'s test hash ` +
        `at ${hash}. Its tests would replay from cache and report success ` +
        'without running. Check `test.dependsOn` in turbo.json.',
    ).not.toBe(hash);
  });

  it('moves the docs test hash when a plugin it reads changes, without building it', () => {
    expect(
      before.docs.filter((t) => /^eslint-plugin-.*#build$/.test(t.taskId)),
    ).toEqual([]);
    expect(
      testHash('docs', afterDocsUpstream.docs),
      'docs#test needs `^transit` in turbo.json',
    ).not.toBe(testHash('docs', before.docs));
  });

  it('the probe is real — a package the edit cannot reach keeps its hash', () => {
    // Without this, a `testHash` that returned something random would satisfy
    // the assertions above for the wrong reason.
    expect(testHash(DEPENDENT, afterDocsUpstream.dependent)).toBe(
      testHash(DEPENDENT, before.dependent),
    );
  });
});
