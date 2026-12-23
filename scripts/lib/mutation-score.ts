/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Pure grading logic for scripts/mutation.mts, kept out of the runner so the
 * ratchet can be asserted without running Stryker (see
 * scripts/__tests__/mutation-ratchet.test.ts).
 */

import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** The subset of mutation-testing-report-schema the ratchet reads. */
export interface MutationReport {
  files: Record<
    string,
    { mutants: { status: string; testsCompleted?: number }[] }
  >;
}

export interface RuleScore {
  /** Killed + Timeout over Killed + Timeout + Survived + NoCoverage, 1 decimal. */
  score: number;
  killed: number;
  survived: number;
  noCoverage: number;
  timeout: number;
}

/**
 * A plugin's banked scores. `pending` lists the rules of a plugin opted in
 * BATCH BY BATCH (a 40-rule plugin is too much survivor triage for one PR):
 * they are deliberately not graded yet, and are not mutated by `--all` or
 * `--plugin` until a later batch banks them. Every shipped rule must be in
 * exactly one of `rules` or `pending`, so a NEW rule still lands unbaselined
 * and fails — `pending` is a named backlog, not a wildcard.
 */
export interface PluginBaseline {
  rules: Record<string, RuleScore>;
  pending?: string[];
}

export interface Baseline {
  $comment?: string | string[];
  plugins: Record<string, PluginBaseline>;
}

export type Verdict =
  | { rule: string; kind: 'ok'; current: number; baseline: number }
  | { rule: string; kind: 'improved'; current: number; baseline: number }
  | { rule: string; kind: 'regressed'; current: number; baseline: number }
  | { rule: string; kind: 'unbaselined'; current: number };

// `src/rules/<rule>/<any>.ts` (most plugins) or `src/rules/<rule>.ts` (the
// flat layout import-next and react-a11y use; its `index.ts` is a barrel).
const RULE_FILE = /(?:^|\/)src\/rules\/(?:([^/]+)\/[^/]+|([^/]+))\.ts$/;
// `src/utils/<file>.ts` — a helper shared by the rules (top level only).
const UTIL_FILE = /(?:^|\/)src\/utils\/([^/]+)\.ts$/;

/**
 * `src/rules/<rule>/index.ts` or `src/rules/<rule>.ts` → `<rule>`. Test files are never mutated, but a
 * caller can pass any path (e.g. a git diff) so they are filtered here too.
 *
 * Given `pluginDir`, a folder with no `index.ts` is a CATEGORY (the layout
 * reliability, conventions, maintainability, operability and react-features
 * use): `src/rules/<category>/<rule>.ts` → `<category>/<rule>`, one unit per
 * rule. Without it every rule in a category would share one unit, so a new
 * rule there would never need its own banked score.
 */
export function ruleOf(file: string, pluginDir?: string): string | undefined {
  if (/\.(test|spec)\.ts$/.test(file) || file.includes('/__tests__/'))
    return undefined;
  // A shared helper the rules import is graded as its own unit.
  const util = UTIL_FILE.exec(file.replaceAll('\\', '/'))?.[1];
  if (util) return util === 'index' ? undefined : `utils/${util}`;
  const m = RULE_FILE.exec(file.replaceAll('\\', '/'));
  const rule = m?.[1] ?? m?.[2];
  if (rule === 'index') return undefined;
  const base = m?.[1] && m[0].slice(m[0].lastIndexOf('/') + 1, -'.ts'.length);
  if (
    pluginDir &&
    base &&
    base !== 'index' &&
    !existsSync(join(pluginDir, 'src', 'rules', rule!, 'index.ts'))
  )
    return `${rule}/${base}`;
  return rule;
}

/**
 * Per-rule scores from a Stryker JSON report.
 *
 * CompileError / RuntimeError / Ignored mutants are excluded, as Stryker's
 * own score excludes them: they never ran against a working rule, so they say
 * nothing about the tests. NoCoverage COUNTS AGAINST the rule — a branch no
 * fixture reaches is the purest form of "this could change unnoticed".
 *
 * A `Survived` mutant that completed ZERO tests is excluded too. It is how the
 * vitest runner reports a mutant that crashed the test FILE at import time
 * (e.g. `createRule({})` — RuleCreator throws before any `it` registers): no
 * test ran, so nothing survived anything. Counting it would charge every rule
 * one phantom survivor for its own definition object.
 *
 * `ran` is the rules this run MUTATED, and every other rule in the report is
 * dropped. The report is not "what this run tested": in incremental mode
 * Stryker copies every mutant OUTSIDE the current `--mutate` scope forward
 * from the last run's state file so they "aren't forgotten" — `--force` only
 * re-tests the in-scope ones. A `--rules a` run's report therefore still lists
 * b, c, … with whatever status they had when last tested; graded, a rule
 * nobody touched can fail the run, and banked, it rewrites a score nobody
 * measured.
 */
export function scoreReport(
  report: MutationReport,
  ran: Iterable<string>,
  pluginDir?: string,
): Record<string, RuleScore> {
  const inRun = new Set(ran);
  const tally = new Map<string, Omit<RuleScore, 'score'>>();
  for (const [file, { mutants }] of Object.entries(report.files)) {
    const rule = ruleOf(file, pluginDir);
    if (!rule || !inRun.has(rule)) continue;
    const t = tally.get(rule) ?? {
      killed: 0,
      survived: 0,
      noCoverage: 0,
      timeout: 0,
    };
    for (const { status, testsCompleted } of mutants) {
      if (status === 'Killed') t.killed++;
      else if (status === 'Survived' && testsCompleted === 0) continue;
      else if (status === 'Survived') t.survived++;
      else if (status === 'NoCoverage') t.noCoverage++;
      else if (status === 'Timeout') t.timeout++;
    }
    tally.set(rule, t);
  }
  const out: Record<string, RuleScore> = {};
  for (const [rule, t] of [...tally].toSorted(([a], [b]) =>
    a.localeCompare(b),
  )) {
    const detected = t.killed + t.timeout;
    const valid = detected + t.survived + t.noCoverage;
    // A rule with no valid mutants (all ignored) has nothing to grade; 100
    // keeps it from reading as a regression the day one mutant appears.
    const score =
      valid === 0 ? 100 : Math.floor((detected / valid) * 1000) / 10;
    out[rule] = { score, ...t };
  }
  return out;
}

/**
 * Grade a run against the banked baseline. Only rules present in the run are
 * graded — a `--since` run that mutated two rules says nothing about the rest.
 *
 * The tolerance is zero on purpose: scores are deterministic for a given
 * source + test set, so any drop means a mutant that used to die now lives.
 */
export function grade(
  current: Record<string, RuleScore>,
  banked: Record<string, RuleScore> | undefined,
): Verdict[] {
  return Object.entries(current).map(([rule, { score }]) => {
    const prior = banked?.[rule];
    if (!prior) return { rule, kind: 'unbaselined', current: score };
    if (score < prior.score)
      return { rule, kind: 'regressed', current: score, baseline: prior.score };
    if (score > prior.score)
      return { rule, kind: 'improved', current: score, baseline: prior.score };
    return { rule, kind: 'ok', current: score, baseline: prior.score };
  });
}

export const failing = (v: Verdict[]) =>
  v.filter((x) => x.kind === 'regressed' || x.kind === 'unbaselined');

/**
 * Merge a run into the baseline. Refuses to LOWER a banked score unless
 * `allowRegression` — lowering the bar has to be a decision visible in the
 * diff, not a side effect of re-running with --update-baseline.
 */
export function bank(
  baseline: Baseline,
  plugin: string,
  current: Record<string, RuleScore>,
  allowRegression: boolean,
): { baseline: Baseline; refused: string[] } {
  const prior = baseline.plugins[plugin]?.rules ?? {};
  const refused: string[] = [];
  const rules: Record<string, RuleScore> = { ...prior };
  for (const [rule, s] of Object.entries(current)) {
    if (prior[rule] && s.score < prior[rule].score && !allowRegression) {
      refused.push(rule);
      continue;
    }
    rules[rule] = s;
  }
  const sorted = Object.fromEntries(
    Object.entries(rules).toSorted(([a], [b]) => a.localeCompare(b)),
  );
  // A rule banked out of `pending` leaves it: that is how a batch graduates.
  const pending = baseline.plugins[plugin]?.pending?.filter(
    (r) => !(r in sorted),
  );
  return {
    baseline: {
      ...baseline,
      plugins: {
        ...baseline.plugins,
        [plugin]: pending?.length
          ? { rules: sorted, pending }
          : { rules: sorted },
      },
    },
    refused,
  };
}

/**
 * Which of a plugin's rules a run mutates. `explicit` (`--rules a,b`) wins —
 * it is how a new batch gets its first scores. Otherwise every shipped rule
 * except the plugin's `pending` backlog, so a rule nobody listed anywhere
 * (a new one) is still mutated and graded `unbaselined`.
 */
export function selectRules(
  shipped: readonly string[],
  entry: PluginBaseline | undefined,
  explicit?: readonly string[],
): string[] {
  if (explicit?.length) {
    const unknown = explicit.filter((r) => !shipped.includes(r));
    if (unknown.length > 0)
      throw new Error(`no such rule(s): ${unknown.join(', ')}`);
    return [...explicit].toSorted();
  }
  const pending = new Set(entry?.pending ?? []);
  return shipped.filter((r) => !pending.has(r)).toSorted();
}

/**
 * The units a plugin ships: `src/rules/<rule>/`, flat `src/rules/<rule>.ts`,
 * and each `src/utils/<file>.ts` as `utils/<file>`. The grader and the
 * baseline lock both read this, so they cannot disagree on what is graded.
 */
export function shippedRules(pluginDir: string): string[] {
  const dir = join(pluginDir, 'src', 'rules');
  const utils = join(pluginDir, 'src', 'utils');
  return [
    ...readdirSync(dir).flatMap((d) =>
      !statSync(join(dir, d)).isDirectory()
        ? [ruleOf(`src/rules/${d}`)]
        : existsSync(join(dir, d, 'index.ts'))
          ? [d]
          : readdirSync(join(dir, d)).map((f) =>
              ruleOf(`src/rules/${d}/${f}`, pluginDir),
            ),
    ),
    ...(existsSync(utils)
      ? readdirSync(utils).map((f) => ruleOf(`src/utils/${f}`))
      : []),
  ]
    .filter((r): r is string => r !== undefined)
    .toSorted();
}

/**
 * Banked mutants per CI job of the full run. A mutant costs 0.2 to 2 seconds
 * on a 4-core runner depending on the plugin's suite, so this is about an hour
 * at worst.
 */
export const SHARD_MUTANTS = 2000;

/** One matrix job of the full run. `rules` is a `--rules` value; '' = no flag. */
export interface Shard {
  id: string;
  plugin: string;
  rules: string;
}

/**
 * Split a plugin's selected rules into CI jobs, first-fit from the largest,
 * by the mutant counts the baseline already holds. A rule is never split, so
 * one rule over the budget gets a job to itself.
 */
export function planShards(
  plugin: string,
  rules: readonly string[],
  entry: PluginBaseline | undefined,
): Shard[] {
  const sizeOf = (rule: string) => {
    const s = entry?.rules[rule];
    return s ? s.killed + s.survived + s.noCoverage + s.timeout : 0;
  };
  const bins: { size: number; rules: string[] }[] = [];
  for (const rule of rules.toSorted((a, b) => sizeOf(b) - sizeOf(a))) {
    const size = sizeOf(rule);
    const bin = bins.find((bin) => bin.size + size <= SHARD_MUTANTS);
    if (bin) {
      bin.size += size;
      bin.rules.push(rule);
    } else bins.push({ size, rules: [rule] });
  }
  if (bins.length === 1) return [{ id: plugin, plugin, rules: '' }];
  return bins.map((bin, i) => ({
    id: `${plugin}-${i + 1}`,
    plugin,
    rules: bin.rules.join(','),
  }));
}
