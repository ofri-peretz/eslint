/**
 * Lock: the fast Quality Gate spends few runner slots, and none twice.
 *
 * eslint, interlace, burgee and serverless share one GitHub Actions runner
 * pool. On 2026-12-07 a PR run here (#1997) had ~15 min of Quality Gate job
 * time and every job waited 12-18 min in the queue first; 21 eslint runs were
 * queued at once. Each job is a queue slot, and five of quality.yml's thirteen
 * work jobs did 9-44s of work behind a full checkout + setup. They are folded
 * into neighbours now. This file holds the line:
 *
 *   1. quality.yml has at most 9 jobs (was 14).
 *   2. `npm run test:scripts` runs once per PR, in quality-full.yml's
 *      `Script & Repo-Config Locks`, not again in quality.yml.
 *   3. Every work job feeds the aggregate `Quality Gate`. `Docs integrity` ran
 *      outside its `needs:` and could fail without blocking anything.
 *   4. The required contexts keep their names (`oxlint (fast pass)`,
 *      `Quality Gate`): a renamed required check never reports.
 *   5. No workflow keys concurrency on `github.run_id`, which makes every main
 *      push its own group, so an older run is never cancelled.
 *
 *   npx vitest run --config scripts/__tests__/vitest.config.mts scripts/__tests__/ci-runner-minutes-lock.test.ts
 *
 * @provenBy {"file":".github/workflows/quality.yml","find":"  publish-metadata:\n    name: Publish Metadata","replace":"  changelog:\n    name: CHANGELOG Check\n    runs-on: ubuntu-latest\n    steps:\n      - run: npm run audit:changelogs\n\n  bench-size:\n    name: Results size guard\n    runs-on: ubuntu-latest\n    steps:\n      - run: npm run check:benchmark-results-size\n\n  publish-metadata:\n    name: Publish Metadata"}
 * @provenBy {"file":".github/workflows/quality.yml","find":"      - run: npm run lint:workflows\n","replace":"      - run: npm run lint:workflows\n      - run: npm run test:scripts\n"}
 * @provenBy {"file":".github/workflows/quality.yml","find":"        markdown,\n","replace":""}
 * @provenBy {"file":".github/workflows/quality.yml","find":"    name: oxlint (fast pass)\n","replace":"    name: oxlint\n"}
 */

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const WF_DIR = join(ROOT, '.github', 'workflows');

type Job = {
  name?: string;
  needs?: string | string[];
  steps?: { run?: string }[];
};
const jobsOf = (file: string): Record<string, Job> =>
  parse(readFileSync(join(WF_DIR, file), 'utf8')).jobs;

const quality = jobsOf('quality.yml');
const runs = (jobs: Record<string, Job>) =>
  Object.values(jobs).flatMap((j) => (j.steps ?? []).map((s) => s.run ?? ''));

describe('quality.yml spends few runner slots', () => {
  it('has at most 9 jobs (14 before 2026-12-07)', () => {
    expect(Object.keys(quality).length).toBeLessThanOrEqual(9);
  });

  it('runs scripts/__tests__ once per PR, in quality-full.yml only', () => {
    expect(runs(quality).filter((r) => r.includes('test:scripts'))).toEqual([]);
    expect(
      runs(jobsOf('quality-full.yml')).some((r) => r.includes('test:scripts')),
    ).toBe(true);
  });

  it('feeds every work job into the aggregate Quality Gate', () => {
    const needs = new Set([quality['quality-gate'].needs].flat());
    const work = Object.keys(quality).filter((k) => k !== 'quality-gate');
    expect(work.filter((k) => !needs.has(k))).toEqual([]);
  });

  it('keeps the required contexts by name', () => {
    const names = Object.values(quality).map((j) => j.name);
    expect(names).toContain('oxlint (fast pass)');
    expect(names).toContain('Quality Gate');
  });
});

describe('concurrency lets a newer push cancel an older run', () => {
  it('no workflow keys its concurrency group on github.run_id', () => {
    const offenders = readdirSync(WF_DIR)
      .filter((f) => f.endsWith('.yml'))
      .filter((f) =>
        /group:[^\n]*github\.run_id/.test(
          readFileSync(join(WF_DIR, f), 'utf8'),
        ),
      );
    expect(offenders).toEqual([]);
  });
});
