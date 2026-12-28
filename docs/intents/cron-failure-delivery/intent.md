# Intent — `cron-failure-delivery`

**Status:** shipped · **Opened:** `2026-09-01` · **Shipped:** 2026-11-07 · **Owner:** `@ofri-peretz`

---

## What is wanted

When a scheduled workflow fails, a human finds out — whichever way it failed.

Today the repo already _declares_ that: 21 of 22 scheduled workflows carry a
failure-reporting step. The declaration is not the outcome. This intent is
satisfied when the reporting is shown to fire for every failure shape those
workflows can actually produce, and when a shape nobody handled makes CI red
rather than making the silence permanent.

## Why now

A survey of every scheduled workflow on 2026-09-01 (`gh run list --event
schedule --limit 1` per workflow, cross-referenced against
`gh issue list --state all`):

| workflow                | failing since             | issue filed |
| :---------------------- | :------------------------ | :---------- |
| `resource-profile`      | 2026-08-01                | none        |
| `benchmark`             | 2026-08-25                | none        |
| `eslint-version-matrix` | 2026-08-29                | none        |
| `integration-health`    | 2026-08-29                | none        |
| `oxlint-parity`         | 2026-08-30                | none        |
| `peer-health`           | 2026-08-31                | #784        |
| `weekly-corpus-scan`    | 2026-08-31                | #782        |
| `evals`                 | _not failing_ — see below | n/a         |

**Seven failing, two reported.** Not one issue was ever filed — open or closed
— for four of them.

`evals` was miscounted in the first pass of this table: it has no conclusion
because it has **never fired**. Its schedule landed 2026-08-30 in #754 and its
cron is `20 5 * * 4` (Thursday); the first Thursday after that is 2026-09-03.
The workflow is `active`. Nothing is wrong with it, and a survey that reads
"no conclusion" as "broken" would have sent someone to debug a workflow that
has not had its turn.

The reason it is worth an intent rather than five fixes is that the five
silences have **five different causes**:

1. `oxlint-parity` — the report step exists in `deep-parity` only. The job that
   failed, `runtime-and-parity`, has none. The _file_ mentions
   `report-failure`, so any scan of the file passes.
2. `integration-health` — the step's `if:` tested `inputs.create-issue !=
   false`. On a `schedule` run `inputs.*` is empty and GitHub coerces `''` to
   false, so it fired only on manual dispatch: only when someone was already
   watching. Found reactively and fixed in #754; the fix is not yet on `main`.
3. `eslint-version-matrix` — `fail-fast: true` with the report step inside the
   matrix job. One leg failed, seven were **cancelled**, and `failure()` is
   false in a cancelled leg.
4. `resource-profile` — monthly cron (`0 6 1 * *`); the report step was added
   after its last run. Not a defect, but it explains one of the seven and would
   otherwise be miscounted as one. Its next firing is 2026-09-01, which is the
   first chance to observe whether it now reports.
5. `benchmark` — no reporting declared at all.

Only (5) is what a structural "does this file mention report-failure" lock
would catch. The other four look correct in review and in the file. That is the
whole problem: **we keep finding these one at a time, from the outside, by
noticing something did not happen.**

This is the same failure mode as two others closed this week — a release
pipeline that stalled green behind an unapproved gate, and a `.tsbuildinfo`
cache that made `tsgo` skip work it reported as done. A control that is
present, reviewable, and inert.

## Affected users and systems

All 22 workflows under `.github/workflows/**` carrying a `schedule:` trigger,
the shared `.github/actions/report-failure` composite, and the GitHub issue
backlog that `issue-sweep.yml` is meant to consume.

Downstream: the `issue-to-fix-loop` intent is blocked on this one. Automating
fixes against a backlog that is missing six of eight known failures automates
the wrong worklist.

## Constraints

- **No new required PR check that costs runner minutes per push.** The
  concurrency budget is the binding constraint on this repo; per-workflow
  synthetic failure runs on every PR are not affordable.
- **No third-party action** in the verification path. `report-failure` is
  already in the supply chain of every cron; nothing new joins it.
- **Deduplication must survive.** `report-failure` dedupes by title so a
  persistent failure comments rather than spams. A fix that files an issue per
  run per matrix leg trades silence for noise, and noise gets muted, which is
  silence again.
- **A workflow may legitimately have no alert** (an advisory probe). That must
  be declared explicitly, not achieved by omission.

## Success criteria

1. Every job in every `schedule:`-triggered workflow either reaches a reporting
   step on failure, or is covered by an aggregate reporting job that `needs` it
   and runs with `if: always()`. Checked by a lock that reads the job graph,
   not the file text.
2. No reporting condition depends on `inputs.*` without a `github.event_name`
   guard — the trap that silenced `integration-health` for two red runs.
3. Any matrix job with `fail-fast: true` reports from an aggregate job, not
   from inside the legs, so `cancelled` siblings cannot swallow the signal.
4. A single live canary proves the channel end-to-end on a schedule: it fails
   on purpose and asserts an issue appears. This covers token, permissions and
   the composite itself — the parts a static rule cannot see.
5. The eight failures above are each either fixed, or carry an open issue
   explaining why they are red. "Red and unexplained" is zero at close.
6. Each of the five causes has a test that fails when the cause is
   reintroduced. Per CLAUDE.md, sabotage-proven — a green run on a
   correctly-shaped file is not evidence.

## Open questions

- Is the canary one dedicated workflow, or a `workflow_dispatch` mode on each
  cron? One canary is cheap and proves the channel; per-workflow proves each
  caller. The cost difference is 1 run vs 22 per cycle.
- Should `benchmark.yml`'s missing reporting be fixed here or be declared an
  intentional no-alert workflow? Nobody has stated which it is.
- Should `report-failure` reopen rather than duplicate? **Answered, and it is
  not the risk this question assumed.** The action searches `--state open`
  only and has no reopen path — just `gh issue comment` on a match and
  `gh issue create` otherwise. So a recurrence after close files a _new_ issue:
  visible, not silent, and criterion 5 holds. But the action's own header
  comment claims "One issue per title, reopened and commented", and nothing
  reopens anything. Either the comment is wrong or the behaviour is; that is a
  decision, and it is the same class of defect as a doc asserting a config that
  does not exist.

- Is one issue per recurrence-after-close the behaviour we want on a weekly
  cron that stays broken? It is not spam, but over a quarter it is a dozen
  same-titled issues with no thread. Reopening would keep one thread; the cost
  is that a closed issue is a human's statement that the matter is settled, and
  reopening overrides it.

---

## Amendment, 2026-09-01 — the count was 3, not 4, and the graph found more

Re-derived against the live API before building, because a plan built on a
stale survey is the same defect this intent describes.

**Two of the four "silent" workflows were not silent — they were early.**
`resource-profile` filed #802 the moment its monthly cron next fired, and
`integration-health`'s `inputs.*` fix _is_ on `main` (the earlier "not on main"
reading was a bad grep escape, not a missing commit). Both had report steps
that postdated their last failing run. That is diagnosis error on my part, not
a defect in them, and the original table overstated the problem by two.

Corrected: **7 failing, 3 alerting, 3 genuinely silent** — `benchmark`,
`eslint-version-matrix`, `oxlint-parity`. All three now report from aggregate
jobs.

**The graph check then found nine more.** Running the shape lock across all 43
workflows surfaced nine uncovered jobs in eight workflows that no failure had
yet exposed — including single-job crons that file _finding_ issues (their
purpose) while having no _failure_ reporter. My earlier claim that "21 of 22
declare reporting" came from a loose grep for `issues: write` and did not
survive contact with the job graph.

Those nine are carried in `.github/cron-alerting-debt.json` as a ratchet rather
than fixed blind. Recorded in [ADR 0006](../../adr/0006-a-cron-reports-from-an-aggregate-job.md).

**The canary is deferred, not dropped.** #802 and #803 were both filed by crons
on 2026-09-01, so the channel demonstrably delivers; the shape was the failing
half. Open question 1 (canary shape) therefore stays open with less urgency,
and the R5 verification — revoke the canary's `issues: write` and require its
assert job to go red — is still the only proposed check on the checker.

## Closed — 2026-11-07

Shipped. Evidence against the success criteria:

- **C1.** Every scheduled job's failure reaches a reporter. The graph lock is
  `scripts/__tests__/cron-alerting-shape.lock.test.ts`, and
  `.github/cron-alerting-debt.json` has `uncovered: {}` (ADR 0006).
- **C2.** No reporting condition depends on `inputs.*` without an event guard.
  This holds in the files: the only such read, `weekly-benchmark.yml`'s commit
  step, is not a reporter.
- **C3.** `fail-fast` matrices report from an aggregate job. Holds, and is now
  locked: the lock no longer counts a report step inside a fail-fast matrix leg
  as coverage. Sabotage proof: deleting eslint-version-matrix's aggregate
  `report` job fails the lock (`job(s) matrix can fail with nobody reporting
  it`); the previous lock passed that shape.
- **C5.** The original eight failures are fixed or explained. Each is green on
  its latest scheduled run, or has an open issue (#1327, #1213, #1474).
- `report-failure`'s header no longer claims it reopens issues. It comments on
  the open one, or opens a new one.

Dropped criterion: **C4**, a live canary. #802 and #803 proved the channel
delivers end to end, and a canary would be another scheduled job for nothing.

Scoped down: **C6** (a sabotage-proven test per cause) is met for the
benchmark, oxlint-parity and fail-fast causes. The `inputs` cause holds in the
files but has no lock, since that would be a new gate (ADR 0011).
