**Accepted:** night loop, under the owner's delegation of 2026-11-26

# Design — the AI reviewer comparison is large enough to decide, and its labels are checked

Intent: [`intent.md`](./intent.md). **Status:** approved.

---

## Requirements

- R1. Every rate `scripts/review-hit-rate.ts` prints carries a 95% Wilson interval: 8/20 prints
  `8/20 = 40% (22–61%)`.
- R2. `--compare before.jsonl after.jsonl` prints both intervals and a verdict: "improved" or
  "worse" only when the intervals do not overlap, otherwise "no detectable change".
- R3. The comparison keeps adding merged PRs until R2 gives a verdict other than "no detectable
  change", or 60 PRs pass. At 60 with no change, the prompt change is reverted.
- R4. `--kappa human-sample.jsonl` reports Cohen's kappa between the model's `label` and a
  human's `humanLabel` for 20 fixed findings. Below 0.6, labels decide nothing.
- R5. Every dump row records `model` and `promptSha`. A dump whose rows were taken under more than
  one model or prompt is refused, and the error names the mixed keys.

## Design

All of it landed in #1803 and #1810, before this design was written; this file records it and
checks each requirement against the code.

| Req | Where                                                                                                                                                         | State                      |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| R1  | `wilson()`, `rate()` in `scripts/review-hit-rate.ts`                                                                                                          | built                      |
| R2  | `verdict()`, `compareDumps()`                                                                                                                                 | built                      |
| R3  | scheduled task `eslint-review-hit-rate-compare` (user level, not in git)                                                                                      | built                      |
| R4  | `kappa()`, `--kappa`; `docs/review-hit-rate/human-sample.jsonl` (20 rows, `humanLabel` empty)                                                                 | code built, labels pending |
| R5  | dump writer sets `model` (from the workflow's `--model` at `promptSha`) and `promptSha`; `compareDumps()` refuses a dump with more than one `model@promptSha` | built                      |

## Verification

`npx vitest run --config scripts/__tests__/vitest.config.mts scripts/__tests__/review-hit-rate.test.ts`
exits non-zero when any of these break:

- R1: `uncertainty › gives the baseline its Wilson interval: 8/20 is 40% (22–61%)` (also 12/13 →
  67–99%).
- R2: `uncertainty › calls a change only when the intervals do not overlap` (overlapping →
  "no detectable change", separated → "improved" and "worse");
  `compareDumps › reports both intervals and a verdict`.
- R4: `kappa › is 1 for full agreement and 0 for agreement no better than chance`.
- R5: `compareDumps › refuses a dump that mixes reviewer prompts`;
  `modelFromWorkflow › reads the --model the review job asks for`.

R3 is checked by reading the task's prompt, which stops at a verdict or 60 PRs.

## Rejected alternatives

- **Refusing a comparison whose baseline and after dump differ in `model` or `promptSha`.** Tried
  in this run (test red on main, green with the check) and reverted. The comparison this intent
  serves is Claude before against Claude after the judgment-only prompt, so the two dumps differ
  in `promptSha` by design, and Claude against CodeRabbit differs in reviewer. Refusing that would
  block the measurement itself. "Never mixed" means never pooled inside one dump, which R5
  enforces. Both keys are printed beside each rate, so a reader sees what changed.
- **A fixed 10-PR comparison.** It cannot separate 40% from 50%; its verdict would be noise.
- **Labelling the 20 findings with a second model instead of a human.** That measures agreement
  between two unvalidated graders, not the grader's accuracy.

## Out of scope

- Correcting the interval for findings clustered within one PR (CodeRabbit's 13 findings came from
  2 PRs). The README warns that its true interval is wider than printed.

## Owner steps

- Fill `humanLabel` (`judgment`, `gate` or `noise`) on the 20 rows of
  `docs/review-hit-rate/human-sample.jsonl` (about 15 minutes), then run
  `npx tsx scripts/review-hit-rate.ts --kappa docs/review-hit-rate/human-sample.jsonl` and record
  the kappa and the disagreeing rows in `docs/review-hit-rate/README.md`. This is the one unmet
  criterion, and only the owner can meet it.
