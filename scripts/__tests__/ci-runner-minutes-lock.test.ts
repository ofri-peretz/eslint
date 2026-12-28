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
 *   1. quality.yml has at most 5 jobs (was 14).
 *   2. `npm run test:scripts` runs once per PR, in quality-full.yml's
 *      `Script & Repo-Config Locks`, not again in quality.yml.
 *   3. Every work job feeds the aggregate `Quality Gate`. `Docs integrity` ran
 *      outside its `needs:` and could fail without blocking anything.
 *   4. The required contexts keep their names (`oxlint (fast pass)`,
 *      `Quality Gate`): a renamed required check never reports.
 *   5. The hook gates and the trigger guard run inside `oxlint (fast pass)`. Their required names
 *      are stand-ins: skipped (a pass, and no runner) unless that job failed.
 *   6. No workflow keys concurrency on `github.run_id`, which makes every main
 *      push its own group, so an older run is never cancelled.
 *   7. No script test starts tsx or turbo through npx: 2.5 s a start on a
 *      laptop, against 0.3 s for the same program started directly.
 *
 *   npx vitest run --config scripts/__tests__/vitest.config.mts scripts/__tests__/ci-runner-minutes-lock.test.ts
 *
 * @provenBy {"file":".github/workflows/quality.yml","find":"  dogfood:\n","replace":"  changelog:\n    name: CHANGELOG Check\n    runs-on: ubuntu-latest\n    steps:\n      - run: npm run audit:changelogs\n\n  bench-size:\n    name: Results size guard\n    runs-on: ubuntu-latest\n    steps:\n      - run: npm run check:benchmark-results-size\n\n  publish-metadata:\n    name: Publish Metadata"}
 * @provenBy {"file":".github/workflows/quality.yml","find":"          npm run lint:workflows\n","replace":"          npm run lint:workflows\n          npm run test:scripts\n"}
 * @provenBy {"file":".github/workflows/quality.yml","find":"[oxlint, dogfood, supply-chain, recall]","replace":"[oxlint, dogfood, supply-chain]"}
 * @provenBy {"file":".github/workflows/quality.yml","find":"    name: oxlint (fast pass)\n","replace":"    name: oxlint\n"}
 * @provenBy {"file":".github/workflows/quality.yml","find":"          npm run check:spellings\n","replace":""}
 * @provenBy {"file":"scripts/__tests__/extract-changelog.test.ts","find":"    process.execPath,\n    [\n      '--import',\n      './node_modules/tsx/dist/loader.mjs',\n","replace":"    'npx',\n    [\n      'tsx',\n"}
 * @provenBy {"file":".github/workflows/quality.yml","find":"        uses: ofri-peretz/ts-monorepo-ci/git-hook-gates@","replace":"        uses: ofri-peretz/ts-monorepo-ci/report-failure@"}
 * @provenBy {"file":".github/workflows/quality.yml","find":"    name: hookset / hookset check\n    needs: [oxlint]\n    if: ${{ always() && needs.oxlint.result != 'success' }}\n","replace":"    name: hookset / hookset check\n    needs: [oxlint]\n"}
 * @provenBy {"file":".github/workflows/quality.yml","find":"        uses: ofri-peretz/ts-monorepo-ci/trigger-guard@","replace":"        uses: ofri-peretz/ts-monorepo-ci/setup@"}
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
  if?: string;
  steps?: { run?: string; uses?: string; if?: string }[];
};
const jobsOf = (file: string): Record<string, Job> =>
  parse(readFileSync(join(WF_DIR, file), 'utf8')).jobs;

const STAND_INS = [
  'hookset-check',
  'hookset-receipts',
  'triggerlist-protect',
  'trigger-guard',
  'review-scope',
];
const everyJob = jobsOf('quality.yml');
const quality = Object.fromEntries(
  Object.entries(everyJob).filter(([id]) => !STAND_INS.includes(id)),
);
const runs = (jobs: Record<string, Job>) =>
  Object.values(jobs).flatMap((j) => (j.steps ?? []).map((s) => s.run ?? ''));

describe('quality.yml spends few runner slots', () => {
  it('has at most 5 jobs (14 before 2026-12-07)', () => {
    expect(Object.keys(quality).length).toBeLessThanOrEqual(5);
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

  // Five jobs became one on 2026-12-24. Each of these was a step of its own, so
  // dropping one from the list would have shown in the checks; now it would not.
  it('still runs every check of the jobs it folded', () => {
    const fast = (quality['oxlint'].steps ?? [])
      .map((s) => s.run ?? '')
      .join('\n');
    const missing = [
      'oxlint',
      'lint:md',
      'sync:root-readme:check',
      'audit:changelogs',
      'check:benchmark-results-size',
      'lint:workflows',
      'check-links',
      'check:utm-links',
      'audit:claims:selftest',
      'audit:claims',
      'intent:check',
      'lint:publish',
      'lint:taxonomy',
      'lint:name-inference',
      'lint:detection-list-coverage',
      'check:spellings',
      'check:key-vocabulary',
      'check:case-registry',
      'lint:triage-sampling',
      'rule-audit:gate',
      'check:rule-cases',
      'check:computed-keys',
      'check:name-vocabulary',
    ].filter((name) => !new RegExp(`npm run ${name}( &&|$)`, 'm').test(fast));
    expect(missing).toEqual([]);
    expect(fast).toContain('npx tsx scripts/run-evals.ts --config');
    expect(fast).toContain('check:format-drift -- --since=HEAD^1');
    expect(fast).toContain('scripts/check-changeset-coverage.ts');
    expect(fast).toContain('scripts/check-fix-carries-test.ts');
  });

  // `check:computed-keys` writes this gitignored file while they run beside it.
  it('keeps the Markdown checks off the file a neighbour writes', () => {
    for (const file of [
      '.markdownlint-cli2.jsonc',
      'scripts/check-markdown-links.ts',
    ]) {
      expect(readFileSync(resolve(ROOT, file), 'utf8'), file).toContain(
        'benchmarks/RULE_CASES.md"',
      );
    }
  });

  it('keeps the required contexts by name', () => {
    const names = Object.values(quality).map((j) => j.name);
    expect(names).toContain('oxlint (fast pass)');
    expect(names).toContain('Quality Gate');
  });

  it('runs the hook gates in the first job, behind their required names', () => {
    const gates = (everyJob.oxlint.steps ?? []).find((s) =>
      s.uses?.startsWith('ofri-peretz/ts-monorepo-ci/git-hook-gates@'),
    );
    expect(gates?.if).toBe('${{ !cancelled() }}');
    const guard = (everyJob.oxlint.steps ?? []).find((s) =>
      s.uses?.startsWith('ofri-peretz/ts-monorepo-ci/trigger-guard@'),
    );
    expect(guard?.uses).toMatch(/@[0-9a-f]{40}$/);
    expect(guard?.if).toBe('${{ !cancelled() }}');
    expect(STAND_INS.map((id) => everyJob[id]?.name)).toEqual([
      'hookset / hookset check',
      'hookset / provedone receipts',
      'triggerlist protect',
      'trigger-guard',
      'Review scope',
    ]);
    for (const id of STAND_INS) {
      expect(everyJob[id].needs).toEqual(['oxlint']);
      expect(everyJob[id].if).toBe(
        "${{ always() && needs.oxlint.result != 'success' }}",
      );
      expect(everyJob[id].steps).toEqual([{ run: 'exit 1' }]);
    }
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

describe('script tests start their programs directly', () => {
  it('no script test starts tsx or turbo through npx', () => {
    const dir = join(ROOT, 'scripts', '__tests__');
    const offenders = readdirSync(dir)
      .filter((f) => f.endsWith('.test.ts'))
      .filter((f) =>
        /'npx',\s*\[\s*'(?:tsx|turbo)'/.test(
          // Without the header: `@provenBy` quotes the start it forbids.
          readFileSync(join(dir, f), 'utf8').replace(/^ \*.*$/gm, ''),
        ),
      );
    expect(offenders).toEqual([]);
  });
});
