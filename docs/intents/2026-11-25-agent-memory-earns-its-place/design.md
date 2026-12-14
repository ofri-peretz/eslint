**Accepted:** night loop, under the owner's delegation of 2026-11-26

# Design — agent memory is checked against the code and measured

Intent: [`intent.md`](./intent.md). **Status:** approved.

---

## Requirements

- **R1** A consolidation run re-checks every concrete claim (path, script, count, PR state) in the
  memory files against the repo or GitHub, fixes or deletes stale notes, never deletes a
  `feedback` note (flags it instead), and appends one dated entry to `CONSOLIDATION_LOG.md` with
  claims checked, fixed and deleted.
- **R2** `MEMORY.md` fails a check above 150 lines or with any line above 150 characters.
- **R3** One on/off measurement of 10 fixed task prompts gives turns to done and wrong first moves
  per task, and ends in a keep-or-stop decision.

## Design

- **R2 (built here).** `scripts/check-memory-index.ts` exports `checkMemoryIndex(text)` (one
  message per breach) and runs as `tsx scripts/check-memory-index.ts <path>`, exit 1 on any
  breach. It takes the path as an argument because the memory directory is local and never in
  git; the repo holds only the check.
- **R1.** The `anthropic-skills:consolidate-memory` skill already does the reflective pass and
  writes `CONSOLIDATION_LOG.md` next to the index. What is missing is the weekly schedule and the
  "claims checked" count in each entry: a scheduled task, which is user-level config (Owner steps).
- **R3.** A one-off run, not code: 10 prompts, each run twice in a fresh session (memory on, then
  `--no-memory` or the directory moved aside), results written as a table into this directory.

## Verification

- R2: `npx vitest run --config scripts/__tests__/vitest.config.mts scripts/__tests__/memory-index.test.ts`
  plants a 151st line and a 151-character entry; both fail. Proven red: with the check returning
  `[]`, 2 of 3 tests fail.
- R2 on the real index (2026-12-14): `tsx scripts/check-memory-index.ts ~/.claude/projects/-Users-ofri-repos-ofriperetz-dev-eslint/memory/MEMORY.md`
  exits 1 with 17 lines over 150 characters (36 lines, under the line limit). The index groups
  many pointers per line; the next consolidation splits them.
- R1: the log has one entry per week with a "checked N claims" count.
- R3: the on/off table exists here with a decision line.

## Rejected alternatives

- **Wire the check into this repo's lefthook or CI.** The memory directory is per-machine and
  absent in CI; a gate that reads a path that may not exist either skips silently or fails for
  every contributor. It belongs in the owner's Stop or SessionStart hook.
- **Count tokens instead of lines.** The documented cut is 200 lines, not tokens; lines are what
  truncates silently.
- **A standing on/off suite.** The intent asks for one measurement to decide on further
  investment; a suite is cost before the decision.

## Out of scope

- Changing what memory says (that is the consolidation run's job, not this check's).
- Any memory content in git.

## Owner steps

- Run the check from a user-level hook (e.g. SessionStart: `npx tsx <eslint>/scripts/check-memory-index.ts <memory>/MEMORY.md`).
- Split the 17 over-long index lines (the next `consolidate-memory` pass can do it).
- Schedule the weekly consolidation task with a "claims checked" count (R1).
- Run the 10-task on/off comparison (R3); it needs fresh interactive sessions.
