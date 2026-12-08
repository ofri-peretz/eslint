---
slug: quality-rule-gap
intent: ./intent.md
opened: 2026-12-07
---

# Spec — close the quality-rule gap to unicorn and sonarjs

> Stage 2 artifact for [intent.md](./intent.md). Build starts only after a human
> adds `spec-accepted` to the PR that carries this file.

## Design

**Shape:** the parity harness that already exists (`scripts/quality-parity.mts`,
driven by `scripts/quality-rule-gap.mts --parity`) is the scoreboard. Every
rule PR moves a row of `gap-list.md` to `covered` and re-records
`parity-baseline.json` in the same commit. A cheap offline check keeps the
baseline in step with the MAP, and the weekly `quality-parity.yml` run catches
drops. Rules ship 3–5 per PR in the order below.

## Rejected alternatives

Vendoring the competitors' test files into each rule's own tests.
SonarJS is LGPL-3.0, and a copy drifts from the pinned release. The harness
fetches them at the pin and keeps only counts.

## What today's numbers really say

The `own tests passed` column in `gap-list.md` reads 0/N for 18 rows that are
already `covered` or `partial`, for example `unicorn/no-thenable` at 0/178. These
rows are not failing. The baseline was recorded in #2010 (05:13 UTC, 2026-12-07)
and the rules shipped after it in c9902ccc2 (05:55 UTC). The baseline row still
reads `"ours": ""`. Re-running the harness on three of them today:

| Competitor rule                       | Ours                                         | Baseline |   Today |
| ------------------------------------- | -------------------------------------------- | -------: | ------: |
| `unicorn/no-thenable`                 | `reliability/no-then-property`               |    0/178 | 136/178 |
| `unicorn/no-duplicate-if-branches`    | `reliability/no-duplicate-branch-body`       |     0/30 |   16/30 |
| `unicorn/no-await-in-promise-methods` | `reliability/no-await-in-promise-combinator` |    0/113 |  61/111 |

Another 28 covered rows read 0/0, meaning none of their cases could run.
Examples are `filename-case` (filenames), `no-abusive-eslint-disable` and
`expiring-todo-comments`. A 0/0 row proves nothing, so the harness has to be
able to run those cases.

## Steps

Each step names the files it touches and the command that proves it done. That
command fails before the step.

1. **Baseline matches the MAP.** Add `--parity --stale` to
   `scripts/quality-rule-gap.mts`. It is offline: no fetch and no lint. It fails
   when a baseline row's `ours` differs from the MAP's. Wire it into
   `quality.yml` next to the gap-list check. Then re-record the baseline.
   - Files: `scripts/quality-rule-gap.mts`, `.github/workflows/quality.yml`,
     `parity-baseline.json`, `gap-list.md`.
   - Proof: `npx tsx scripts/quality-rule-gap.mts --parity --stale` exits 0.
     Today it exits 1 and lists the 18 rows.
2. **Run the 0/0 rows.** Teach the harness the case shapes it skips today:
   - `filename` cases: pass the filename through, not its basename only;
   - directive comments: keep `reportUnusedDisableDirectives` off and read
     reports from the rule's own messages;
   - `competitor options`: map the options per rule where ours has the same
     option, and keep the skip reason where it doesn't.

   Each skip reason that remains goes in the baseline's `skipped`. The intent
   requires a reason for every case left out.
   - Files: `scripts/quality-parity.mts`.
   - Proof: `--parity` leaves no `covered` row at 0/0 unless every one of its
     cases has a `skipped` reason, and `--stale` asserts this.

3. **Bring the covered rules to 100% of in-scope cases.** Fix rules in the
   order of how many cases they fail. Each fix that adds a case adds it to our
   own `*.test.ts`, never the competitor's file.
   - Files: `packages/eslint-plugin-{reliability,maintainability,conventions}/src/rules/**`.
   - Proof: `npx tsx scripts/quality-rule-gap.mts --parity` shows
     `passed == total` for each covered row, and `--parity --check` is green.
4. **Ship the rest of the ranked 20, then the "next after 20" list.** One PR per
   3–5 rules. Each PR passes the new-rule gates (tests, docs page, LLM message
   format, oxlint runtime survey, fidelity model, mutation baseline, ILB case)
   and lands at 100% of in-scope cases.
   - Files: per rule, plus the MAP in `quality-rule-gap.mts`.
   - Proof: that rule's row in `gap-list.md` reads `covered` with
     `passed == total`.
5. **Then by category**: sonarjs rules not yet mapped, then unicorn's
   preferences, placed by open decision 1.
   - Proof: `--summary` shows 0 `missing` for each plugin.
6. **Stricter grading once the floor holds.** Once every covered row passes
   100% of report/no-report, extend `runCase` to compare the error count, and
   the fix output where the competitor's case has an `output`. This adds the
   intent's autofix-coverage column.
   - Files: `scripts/quality-parity.mts`, `gap-list.md`.
   - Proof: the new column appears in `--summary`.
7. **The measured-numbers half of the intent.** Compare false positives on the
   shared corpus and lint time per 1k files against both competitors, using the
   existing ILB and benchmark suites, under ESLint and oxlint.
   - Proof: rows in `benchmark-results/` that the README claims cite.

## Checks

| Check                                            | Catches                                       | Red today?                        |
| ------------------------------------------------ | --------------------------------------------- | --------------------------------- |
| `--parity --stale` (new, offline, every PR)      | a rule mapped without re-recording parity     | yes: 18 rows                      |
| `--parity --check` (weekly `quality-parity.yml`) | a rule passes fewer cases than its baseline   | no; it guards against later drops |
| gap-list freshness (existing)                    | MAP edited without regenerating `gap-list.md` | no                                |

## Open decisions (defaults taken unless changed at the gate)

1. **Where unicorn's preference rules go.** Default: the existing
   `modernization` and `conventions` plugins, off in `recommended` unless
   unicorn recommends them. A team can then take the bug rules without the style
   opinions by using `recommended`. Alternative: a new style plugin.
2. **The 50 type-aware sonarjs rules.** Default: keep them excluded under the
   type-awareness policy, and review again when oxlint's tsgolint can give JS
   plugins type information. Today it can't, as eslint#2034 measured.
   Alternative: an opt-in type-aware config.
3. **Target date.** Keep 2027-06-30 for 100% on both plugins' in-scope cases.
   unicorn has 41,798 cases, so step 2 may move a lot of them into scope. Re-set
   the date after step 2 if the in-scope count changes by more than 2x.
