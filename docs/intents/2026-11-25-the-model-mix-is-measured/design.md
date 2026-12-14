**Accepted:** night loop, under the owner's delegation of 2026-11-26

# Design — which model does the work is measured

Intent: [`intent.md`](./intent.md). **Status:** approved.

---

## Requirements

- **R1** A script over local transcripts counts subagent runs per day by model and by agent type,
  with tokens per model, and its totals match a hand count of a fixture.
- **R2** One week with the per-message hand-off line and one without, routing unchanged, compared on
  worker share, Haiku share, main-context tokens per turn and run time.
- **R3** The empty-worker rate is measured; under 5% keeps the workers.

## Design

All code lives in `ofri-peretz/subagent-gateway`; this directory holds the decision record.

- **R1 (built).** `scripts/model-mix.mjs` reads
  `~/.claude/projects/<project>/<session>/subagents/agent-<id>.meta.json` and the sibling `.jsonl`,
  takes the model each run's requests used (not the meta's), sums usage tokens, and prints counts
  only. Pure logic is in `scripts/model-mix-core.mjs` (`runOf`, `summarize`). Landed in
  subagent-gateway#24; Haiku escalations in #37; mutation-tested in #45/#46.
- **R2 (switch built, run pending).** `/gateway handoff off|on` (subagent-gateway#25) drops only
  the hand-off line and leaves routing alone, so one variable moves. The two weeks are calendar
  time, not code (Owner steps).
- **R3 (measured here).** `model-mix` marks a finished run "empty" when its last 600 characters say
  it could not do the work (`could not`, `unable to`, `permission denied`, …). A text heuristic,
  reported as such.

## Verification

- R1: `npx vitest run tests/model-mix.test.ts` in subagent-gateway (12 tests: model from the
  requests not the meta, token sums, blank/broken lines skipped, empty detection, summary shares).
- R3, measured 2026-12-14 with `node scripts/model-mix.mjs --days 7` (runs since 2026-12-07):

  | Scope                                  | Runs | Empty | Rate |
  | -------------------------------------- | ---: | ----: | ---: |
  | All subagents                          | 1211 |    60 | 5.0% |
  | Gateway workers (`subagent-gateway:*`) |  326 |    32 | 9.8% |
  | `general-purpose` on Sonnet            |  812 |    20 | 2.5% |

  Haiku took 30% of runs (intent baseline: 12%). Escalations recorded: 0.
  **R3 is not met for the gateway workers**: 9.8% against a 5% bar. Before acting on it, the
  heuristic's precision needs one hand-read of the 32 flagged runs: a worker that correctly
  reports "could not find X" is a right answer, not an empty one.

- R2: a table in this directory, one row per week, with a keep-or-drop line for the hand-off
  instruction.

## Rejected

- **Trust the plugin's own savings counters.** They showed impossible numbers; that is why R1
  exists.
- **Drop the workers now on the 9.8%.** The flag is a regex over the answer's tail; "could not find
  a match" is a valid result for a search worker. Deciding on an unvalidated heuristic is the
  mistake R1 was written to stop.
- **Detect empties by a follow-up main-model read of the same file.** Needs cross-run joins over
  the main transcript for a number the hand-read settles once.

## Out of scope

- Changing routing or the worker prompts (a later intent, once R2 and the hand-read are in).
- Any transcript content leaving this machine.

## Owner steps

- Run R2: `/gateway handoff off` for one week, then `on` for one, `model-mix --days 7 --json` at
  the end of each; note side-by-side run time.
- Hand-read the 32 flagged worker runs and record how many were truly empty.
