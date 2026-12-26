/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 *
 * @provenBy {"file":".github/workflows/mutation.yml","find":"contains(needs.*.result, 'cancelled')","replace":"false"}
 * @provenBy {"file":".github/workflows/mutation.yml","find":"github.event_name != 'workflow_dispatch'","replace":"github.event_name == 'schedule'"}
 * @provenBy {"file":".github/workflows/mutation.yml","find":"github.event_name == 'push' && github.sha || github.ref","replace":"github.ref"}
 * @provenBy {"file":".github/workflows/mutation.yml","find":"npm run --silent mutation -- --all --plan","replace":"echo '[]'"}
 * @provenBy {"file":".github/workflows/mutation.yml","find":"      max-parallel: 8\n","replace":""}
 * @provenBy {"file":"scripts/lib/mutation-score.ts","find":"bin.size + size <= SHARD_MUTANTS","replace":"true"}
 */

/**
 * The full mutation run finishes, and says so when it does not.
 *
 * One job ran every opted-in plugin in series under a 90-minute cap. The cap
 * was sized for two plugins; by 14, eight weekly runs in a row (2026-10-24 to
 * 2026-12-12) were cancelled at 90 minutes with one plugin graded. The alarm
 * was a step guarded by `failure()`, which is false in a job its timeout
 * cancelled, so nobody was told.
 */

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parse } from 'yaml';
import {
  planShards,
  selectRules,
  SHARD_MUTANTS,
  shippedRules,
  type Baseline,
} from '../lib/mutation-score';

const ROOT = resolve(__dirname, '..', '..');

type Job = {
  outputs?: Record<string, string>;
  if?: string;
  needs?: string | string[];
  strategy?: {
    'fail-fast'?: boolean;
    'max-parallel'?: number;
    matrix?: { include?: string };
  };
  steps: { uses?: string; run?: string }[];
};
const { on, concurrency, jobs } = parse(
  readFileSync(join(ROOT, '.github/workflows/mutation.yml'), 'utf8'),
) as {
  on: Record<string, { branches?: string[] }>;
  concurrency: { group: string; 'cancel-in-progress': boolean };
  jobs: Record<string, Job>;
};
const runs = (j: Job) => j.steps.map((s) => s.run ?? '').join('\n');

const baseline = JSON.parse(
  readFileSync(join(ROOT, '.agent/mutation-baseline.json'), 'utf8'),
) as Baseline;

describe('mutation.yml: the full run', () => {
  it('fans out over the plan, not over one job or a hand-written list', () => {
    expect(jobs.plan, 'no plan job').toBeDefined();
    expect(runs(jobs.plan)).toMatch(/mutation -- --all --plan/);
    expect(jobs.full.strategy?.matrix?.include).toBe(
      '${{ fromJSON(needs.plan.outputs.shards) }}',
    );
    expect(jobs.plan.outputs?.shards).toBe('${{ steps.plan.outputs.shards }}');
    expect(runs(jobs.plan)).toContain(
      'echo "shards=$shards" >> "$GITHUB_OUTPUT"',
    );
    expect(jobs.plan.if).toBe("github.event_name != 'push'");
    expect(jobs.full.if).toBe("needs.plan.outputs.shards != '[]'");
    // Without --rules every shard of a split plugin would mutate all of it.
    expect(runs(jobs.full)).toContain(
      '--plugin "$PLUGIN" ${RULES:+--rules "$RULES"}',
    );
    // One leg's score drop must not cancel the others' grading.
    expect(jobs.full.strategy?.['fail-fast']).toBe(false);
    expect(jobs.full.strategy?.['max-parallel']).toBeLessThanOrEqual(10);
  });

  it('never mutates every plugin in one job', () => {
    for (const [id, job] of Object.entries(jobs))
      for (const line of runs(job).split('\n'))
        if (line.includes('--all'))
          expect(line, `job "${id}"`).toMatch(/--since|--plan/);
  });

  it('reports a leg that failed or timed out, from a job outside the matrix', () => {
    const reporters = Object.entries(jobs).filter(([, j]) =>
      j.steps.some((s) => s.uses?.includes('report-failure')),
    );
    expect(reporters.map(([id]) => id)).toEqual(['report']);
    const [[, report]] = reporters;
    expect(report.needs).toEqual(
      expect.arrayContaining(['mutate', 'plan', 'full']),
    );
    // `failure()` alone is false for a job its own timeout cancelled.
    expect(report.if).toBe(
      "always() && github.event_name != 'workflow_dispatch' && " +
        "(contains(needs.*.result, 'failure') || contains(needs.*.result, 'cancelled'))",
    );
  });
});

describe('mutation.yml: after a merge', () => {
  it('grades every merge to main against the commit before it', () => {
    expect(on.push?.branches).toEqual(['main']);
    expect(on).not.toHaveProperty('pull_request');
    expect(jobs.mutate.if).toBe("github.event_name == 'push'");
    expect(runs(jobs.mutate)).toContain('--all --since "$BEFORE"');
  });

  it('is never cancelled by the next merge', () => {
    expect(concurrency.group).toContain('github.sha');
    expect(concurrency['cancel-in-progress']).toBe(false);
  });
});

describe('planShards', () => {
  it('grades every selected rule of every opted-in plugin exactly once', () => {
    for (const [plugin, entry] of Object.entries(baseline.plugins)) {
      const rules = selectRules(
        shippedRules(join(ROOT, 'packages', `eslint-plugin-${plugin}`)),
        entry,
      );
      const shards = planShards(plugin, rules, entry);
      if (rules.length === 0) expect(shards).toEqual([]);
      // An unsplit plugin names no rules: `--plugin` alone selects them.
      else if (shards.length === 1)
        expect(shards).toEqual([{ id: plugin, plugin, rules: '' }]);
      else {
        expect(shards.flatMap((s) => s.rules.split(',')).toSorted()).toEqual(
          rules,
        );
        expect(new Set(shards.map((s) => s.id)).size).toBe(shards.length);
      }
    }
  });

  it('keeps a shard under the budget unless one rule alone exceeds it', () => {
    const size = (killed: number) => ({
      score: 100,
      killed,
      survived: 0,
      noCoverage: 0,
      timeout: 0,
    });
    const rules = {
      big: size(SHARD_MUTANTS + 1),
      half: size(SHARD_MUTANTS / 2),
      other: size(SHARD_MUTANTS / 2),
      small: size(1),
    };
    expect(
      planShards('p', [...Object.keys(rules), 'unbanked'], { rules }).map(
        (s) => s.rules,
      ),
    ).toEqual(['big', 'half,other,unbanked', 'small']);
  });
});
