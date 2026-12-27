/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 *
 * @provenBy {"file":".github/workflows/quality-full.yml","find":"run: npm run --silent check:format-drift","replace":"run: npm run mutation -- --all"}
 * @provenBy {"file":"scripts/mutation.mts","find":"'run', '--container',","replace":"'run',"}
 * @provenBy {"file":"scripts/mutation.mts","find":"path.relative(pluginDir, CONFIG)","replace":"CONFIG"}
 * @provenBy {"file":"scripts/mutation/oxmutate.config.mjs","find":"'MUTATION_MUTATE', ","replace":""}
 * @provenBy {"file":"scripts/lib/mutation-score.ts","find":"bin.size + size <= SHARD_MUTANTS","replace":"true"}
 */

/**
 * Mutation testing runs on a developer's machine, in a container, and never in
 * GitHub Actions. CI enforces rules; a mutation run held shared runners for
 * hours (docs/MUTATION_TESTING.md, "Where it runs").
 */

import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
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

const baseline = JSON.parse(
  readFileSync(join(ROOT, '.agent/mutation-baseline.json'), 'utf8'),
) as Baseline;

/** A command that mutates, in a step's `run:` text. */
const MUTATES =
  /scripts\/mutation\.mts|\bnpm run (?:--silent )?(?:mutation|ilb:mutate)\b|(?:^\s*|[;&|(]\s*|\bnpx (?:--no )?)oxmutate\s|\bstryker run\b/m;

type Steps = { steps?: { run?: string }[] };

/** Every `run:` of every workflow job and composite action under `.github/`. */
const githubRuns = readdirSync(join(ROOT, '.github'), { recursive: true })
  .map(String)
  .filter((f) => /\.ya?ml$/.test(f))
  .flatMap((file) => {
    const doc = parse(readFileSync(join(ROOT, '.github', file), 'utf8')) as {
      jobs?: Record<string, Steps>;
      runs?: Steps;
    } | null;
    return [...Object.values(doc?.jobs ?? {}), doc?.runs ?? {}]
      .flatMap((job) => job.steps ?? [])
      .map((step) => ({ file, run: step.run ?? '' }));
  });

describe('mutation testing stays off GitHub Actions', () => {
  it('no workflow or composite action runs one', () => {
    expect(githubRuns.length).toBeGreaterThan(50);
    expect(githubRuns.filter(({ run }) => MUTATES.test(run))).toEqual([]);
    expect(existsSync(join(ROOT, '.github/workflows/mutation.yml'))).toBe(
      false,
    );
  });

  it.each([
    'npm run mutation -- --all --since "$BEFORE" --concurrency 4',
    'npm run --silent mutation -- --all --plan',
    'cd packages/x && npx --no oxmutate run',
    'npx stryker run',
  ])('would catch `%s`', (run) => expect(run).toMatch(MUTATES));

  it('a local run always uses the container', () => {
    expect(readFileSync(join(ROOT, 'scripts/mutation.mts'), 'utf8')).toContain(
      "'run', '--container',",
    );
  });

  it('the container can find the config and what to mutate', () => {
    const script = readFileSync(join(ROOT, 'scripts/mutation.mts'), 'utf8');
    expect(script).toContain('path.relative(pluginDir, CONFIG)');
    const config = readFileSync(
      join(ROOT, 'scripts/mutation/oxmutate.config.mjs'),
      'utf8',
    );
    const forwarded = /\benv: \[([^\]]*)\]/.exec(config)?.[1] ?? '';
    const read = config.matchAll(/process\.env\.(MUTATION_\w+)/g);
    for (const [, name] of read) expect(forwarded).toContain(`'${name}'`);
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
