/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 *
 * @provenBy {"file":"scripts/lib/mutation-score.ts","find":"    if (score < prior.score)\n      return { rule, kind: 'regressed', current: score, baseline: prior.score };\n","replace":""}
 * @provenBy {"file":"scripts/lib/mutation-score.ts","find":"    if (prior[rule] && s.score < prior[rule].score && !allowRegression) {","replace":"    if (false) {"}
 * @provenBy {"file":"scripts/lib/mutation-score.ts","find":"      else if (status === 'Survived' && testsCompleted === 0) continue;\n","replace":""}
 * @provenBy {"file":"scripts/lib/mutation-score.ts","find":"  return shipped.filter((r) => !pending.has(r)).toSorted();","replace":"  return [...shipped].toSorted();"}
 * @provenBy {"file":"scripts/lib/mutation-score.ts","find":"    (r) => !(r in sorted),","replace":"    (r) => r !== '',"}
 * @provenBy {"file":"scripts/lib/mutation-score.ts","find":"    if (!rule || !inRun.has(rule)) continue;","replace":"    if (!rule) continue;"}
 * @provenBy {"file":".agent/mutation-baseline.json","find":"\"require-max-age\": {","replace":"\"require-max-age-renamed\": {"}
 */

/**
 * The mutation-score ratchet grades what it claims to grade.
 *
 * Stryker scores are only a gate if three things hold, and each one has a
 * quiet way to stop holding while everything stays green:
 *
 *   a drop fails      — a grader that only reports "improved" / "ok" turns the
 *                       baseline into a scoreboard nobody is held to
 *   lowering is loud  — `--update-baseline` after a regression must not bank
 *                       the lower number as a side effect; that is the same
 *                       regression, laundered through a re-run
 *   every rule counts — an opted-in plugin whose new rule has no banked score
 *                       is a rule the PR job grades as "unbaselined" exactly
 *                       once, on the PR that adds it, and never again unless
 *                       someone remembers
 *
 * Two cases are measurement artefacts, not policy. A report is not "what this
 * run tested": Stryker's incremental mode carries every out-of-scope rule's
 * last result into it, so only the rules the run mutated are graded. And the
 * vitest runner reports a mutant that crashes a test FILE at import as
 * `Survived` with zero tests completed. Counted, it charges every rule a
 * phantom survivor.
 */

import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  bank,
  failing,
  grade,
  ruleOf,
  scoreReport,
  selectRules,
  shippedRules,
  type Baseline,
} from '../lib/mutation-score';

const ROOT = resolve(__dirname, '..', '..');

const s = (score: number) => ({
  score,
  killed: 0,
  survived: 0,
  noCoverage: 0,
  timeout: 0,
});

describe('grade', () => {
  it('fails a rule whose score dropped', () => {
    const v = grade({ r: s(79.9) }, { r: s(80) });
    expect(v).toEqual([
      { rule: 'r', kind: 'regressed', current: 79.9, baseline: 80 },
    ]);
    expect(failing(v)).toHaveLength(1);
  });

  it('fails a rule with no banked score', () => {
    expect(failing(grade({ r: s(100) }, {}))).toEqual([
      { rule: 'r', kind: 'unbaselined', current: 100 },
    ]);
  });

  it('passes an equal or better score and only grades the rules that ran', () => {
    const v = grade({ a: s(80), b: s(90) }, { a: s(80), b: s(85), c: s(99) });
    expect(v.map((x) => x.kind)).toEqual(['ok', 'improved']);
    expect(failing(v)).toEqual([]);
  });
});

describe('bank', () => {
  const base: Baseline = { plugins: { p: { rules: { a: s(80), b: s(70) } } } };

  it('refuses to lower a banked score without --allow-regression', () => {
    const r = bank(base, 'p', { a: s(60), b: s(75) }, false);
    expect(r.refused).toEqual(['a']);
    expect(r.baseline.plugins.p.rules.a.score).toBe(80);
    expect(r.baseline.plugins.p.rules.b.score).toBe(75);
  });

  it('lowers it when the regression is the stated decision', () => {
    expect(
      bank(base, 'p', { a: s(60) }, true).baseline.plugins.p.rules.a.score,
    ).toBe(60);
  });

  it('a scoped run merges instead of dropping the rules it did not mutate', () => {
    expect(
      Object.keys(
        bank(base, 'p', { c: s(50) }, false).baseline.plugins.p.rules,
      ),
    ).toEqual(['a', 'b', 'c']);
  });
});

describe('batch opt-in (`pending`)', () => {
  const shipped = ['a', 'b', 'c', 'd'];

  it('mutates every shipped rule except the pending backlog', () => {
    expect(selectRules(shipped, { rules: {}, pending: ['c', 'd'] })).toEqual([
      'a',
      'b',
    ]);
  });

  it('still mutates a rule listed nowhere, so a new rule lands unbaselined', () => {
    expect(
      selectRules(shipped, { rules: { a: s(80) }, pending: ['b', 'c'] }),
    ).toEqual(['a', 'd']);
  });

  it('--rules names a batch explicitly, and an unknown name is an error', () => {
    expect(selectRules(shipped, { rules: {}, pending: ['c'] }, ['c'])).toEqual([
      'c',
    ]);
    expect(() => selectRules(shipped, undefined, ['nope'])).toThrow(/nope/);
  });

  it('banking a pending rule graduates it out of the backlog', () => {
    const base: Baseline = {
      plugins: { p: { rules: { a: s(80) }, pending: ['b', 'c'] } },
    };
    const r = bank(base, 'p', { b: s(70) }, false).baseline.plugins.p;
    expect(Object.keys(r.rules)).toEqual(['a', 'b']);
    expect(r.pending).toEqual(['c']);
    expect(
      bank(base, 'p', { b: s(70), c: s(60) }, false).baseline.plugins.p,
    ).not.toHaveProperty('pending');
  });
});

describe('scoreReport', () => {
  const m = (status: string, testsCompleted?: number) => ({
    status,
    testsCompleted,
  });

  it('scores per rule: Killed+Timeout over Killed+Timeout+Survived+NoCoverage', () => {
    const scores = scoreReport(
      {
        files: {
          'src/rules/a/index.ts': {
            mutants: [
              m('Killed', 3),
              m('Timeout', 1),
              m('Survived', 2),
              m('NoCoverage', 0),
              m('Ignored'),
              m('CompileError'),
            ],
          },
        },
      },
      ['a'],
    );
    expect(scores.a).toEqual({
      score: 50,
      killed: 1,
      timeout: 1,
      survived: 1,
      noCoverage: 1,
    });
  });

  it('does not count a survivor that ran zero tests (a test file that crashed at import)', () => {
    const scores = scoreReport(
      {
        files: {
          'src/rules/a/index.ts': {
            mutants: [m('Killed', 4), m('Survived', 0)],
          },
        },
      },
      ['a'],
    );
    expect(scores.a.score).toBe(100);
  });

  // browser-security batch 2: `--rules <13 pending rules>` printed
  // `REGRESSED no-disabled-certificate-validation 94.2 (baseline 94.3)` and
  // exited 1. That batch-1 rule was not mutated; Stryker's incremental mode
  // had copied its last-known mutants into the report, and the grader graded
  // every rule the report named.
  it('scores only the rules this run mutated, not the ones the incremental cache carried in', () => {
    const report = {
      files: {
        'src/rules/a/index.ts': { mutants: [m('Killed', 1), m('Survived', 1)] },
        'src/rules/stale/index.ts': { mutants: [m('Survived', 1)] },
      },
    };
    const scores = scoreReport(report, ['a']);
    expect(Object.keys(scores)).toEqual(['a']);
    // the stale rule neither fails the run…
    expect(failing(grade(scores, { a: s(50), stale: s(100) }))).toEqual([]);
    // …nor gets banked (refused, or written) by --update-baseline
    const base: Baseline = { plugins: { p: { rules: { stale: s(100) } } } };
    const r = bank(base, 'p', scores, false);
    expect(r.refused).toEqual([]);
    expect(r.baseline.plugins.p.rules.stale.score).toBe(100);
    // a rule that DID run and dropped still fails
    expect(failing(grade(scores, { a: s(60) }))).toHaveLength(1);
  });

  it('grades a shared helper as its own unit, `utils/<file>`', () => {
    // Rules lean on src/utils helpers; a mutant there is as live as one in a
    // rule, and was never mutated before.
    expect(ruleOf('packages/eslint-plugin-x/src/utils/sdk.ts')).toBe(
      'utils/sdk',
    );
    expect(ruleOf('src/utils/index.ts')).toBeUndefined();
    expect(ruleOf('src/utils/sdk.test.ts')).toBeUndefined();
    expect(ruleOf('src/utils/nested/deep.ts')).toBeUndefined();
  });

  it('maps only rule sources to rules', () => {
    expect(ruleOf('packages/eslint-plugin-x/src/rules/no-foo/index.ts')).toBe(
      'no-foo',
    );
    expect(ruleOf('src/rules/no-foo/helpers.ts')).toBe('no-foo');
    expect(ruleOf('src/rules/no-foo/no-foo.test.ts')).toBeUndefined();
    expect(ruleOf('src/utils/index.ts')).toBeUndefined();
    expect(ruleOf('src/rules/alt-text.ts')).toBe('alt-text');
    expect(ruleOf('src/rules/index.ts')).toBeUndefined();
  });

  // A category folder (no index.ts) holds many rules: each is its own unit,
  // or a new rule there would hide inside its category's banked score.
  it('maps a rule in a category folder to <category>/<rule>', () => {
    const rel = join(ROOT, 'packages', 'eslint-plugin-reliability');
    expect(ruleOf('src/rules/error-handling/no-silent-errors.ts', rel)).toBe(
      'error-handling/no-silent-errors',
    );
    const sec = join(ROOT, 'packages', 'eslint-plugin-browser-security');
    expect(ruleOf('src/rules/no-http-urls/helpers.ts', sec)).toBe(
      'no-http-urls',
    );
  });
});

describe('the committed baseline', () => {
  const baseline = JSON.parse(
    readFileSync(join(ROOT, '.agent/mutation-baseline.json'), 'utf8'),
  ) as Baseline;

  it('opts at least one plugin in (an empty baseline gates nothing)', () => {
    expect(Object.keys(baseline.plugins).length).toBeGreaterThan(0);
  });

  // Every plugin is opted in, its ungraded rules parked in `pending`. So a NEW
  // rule in any plugin fails the next test until its score is banked: this
  // required lock, not the path-filtered mutation job, is what makes it stick.
  it('opts every plugin in, so a new rule anywhere needs a banked score', () => {
    const all = readdirSync(join(ROOT, 'packages'))
      .filter((d) => d.startsWith('eslint-plugin-'))
      .map((d) => d.slice('eslint-plugin-'.length))
      .toSorted();
    expect(
      all.filter((p) => !(p in baseline.plugins)),
      'add the plugin to .agent/mutation-baseline.json: { "rules": {}, "pending": [<every rule it ships>] }',
    ).toEqual([]);
  });

  it.each(Object.keys(baseline.plugins))(
    '%s has a banked score, or a place in its pending backlog, for every rule and helper it ships',
    (plugin) => {
      const shipped = shippedRules(
        join(ROOT, 'packages', `eslint-plugin-${plugin}`),
      );
      const { rules, pending = [] } = baseline.plugins[plugin];
      // Disjoint: a rule is graded or it is pending, never both.
      expect(pending.filter((r) => r in rules)).toEqual([]);
      expect(
        [...Object.keys(rules), ...pending].toSorted(),
        `new rule? bank it: npm run mutation -- --plugin ${plugin} --rules <rule> --update-baseline (removed or renamed one: edit its pending entry)`,
      ).toEqual(shipped);
    },
  );
});
