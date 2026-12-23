---
name: ship-a-pr
description: Use when opening, checking or merging a PR here, or confirming its deploy reached production.
---

# Shipping a change

`git push origin main` is blocked by branch protection. The loop is
**branch → commit → push → PR → checks → merge → scheduled release → confirm production**.

## 1. Branch from main

```bash
git fetch origin main && git checkout -b <type>/<short-slug> origin/main
```

Prefixes the linter accepts: `feat/ fix/ chore/ ci/ docs/ refactor/`.

## 2. Commit

commitlint checks the subject and names the valid scopes when it rejects one; a rejection is a
**message** problem, never a source one. Body via HEREDOC, Claude co-author trailer.

## 3. Push and open the PR

```bash
git push origin <branch>
gh -R ofri-peretz/eslint pr create --base main --head <branch> --title "..." --body "..."
```

Body: `## Summary` (one bullet per logical change), `## Test plan` (commands run and their
outcome; name any lock added), `## After merge`.

## 4. Wait, then merge through the gate

```bash
gh pr checks <PR> --watch                 # blocks until nothing is pending
scripts/pr-merge-gate.sh <PR> --merge     # refuses unless every check is SUCCESS
```

`--watch` returning means nothing is _pending_, not that everything passed. The gate script is
the merge procedure: it reads both check shapes (CheckRun and StatusContext), refuses any
non-success check (stricter than branch protection, deliberately), refuses `BEHIND` and `DIRTY`,
and uses `--admin` only for a fully green branch held up by a review. Its error names the fix.
`scripts/__tests__/merge-procedure.test.ts` runs it against a fake `gh`.

**Branch protection requires exactly three contexts.** `scripts/setup-branch-protection.sh`
declares them and `scripts/__tests__/claude-md-contract.test.ts` holds this list to it:

```text
oxlint (fast pass)     — the cheap loop, every push
Quality (Full) Gate    — the heavy gate, and the one that actually blocks
review                 — the automated reviewer (claude-code-review.yml)
```

`Quality (Full) Gate` runs on `ready_for_review`, `labeled` and `synchronize`: a draft without the
`run-full-ci` label never gets it, and the gate script says so.

### After the merge

`Quality (Full)` also runs on **push to `main`**, and a failure there opens a tracking issue
titled `main is red — the full quality gate failed after a merge` (the heavy gate is otherwise
PR-scoped, so a broken merge would sit red until the weekly cron). If you see that issue, the merge that caused it is the head of `main`.

## 5. Confirm the deploy actually landed

Merging does not deploy. `scheduled-release.yml` runs at 07:00 and 19:00 Eastern, or now with
`gh workflow run scheduled-release.yml`, and dispatches the deploy if docs changed since the
live commit. **Don't claim "live"** until all three hold:

1. `gh run list --workflow=scheduled-release.yml --limit=1` → `completed success` on or after the merge commit
2. the dispatched per-app workflow also `completed success`
3. the production URL HEADs 2xx

`docs` → `deploy-docs.yml` → eslint.interlace.tools, the only app this repo deploys
(storybook and ds deploy from ofri-peretz/interlace).

If `scheduled-release.yml` ran but no per-app workflow did, nothing was turbo-affected (e.g. a
workflow-only or root-docs change). That is the expected silent path — confirm in the `affected`
job summary.

## 6. Verify the lock

Per the regression policy in CLAUDE.md: confirm the lock for this change would have caught the
bug pre-deploy.

## Gotchas

Each one cost a session time on 2026-12-20 (`~/repos/.decisions/STUCK-LOG.md`).

- **A push that times out may still have landed.** Under machine load the pre-push battery can
  run past the harness limit. Before you retry, run `git log origin/<branch> -1`. Run it through
  `test-slot` in the background, never with `--no-verify`.
- **Another session may own the branch.** If `git log origin/<branch>` shows commits you did not
  push, stop and leave the PR to that session. Two sessions pushing the same branch is how
  burgee#2101 stalled.
- **A commitlint rejection is a message problem.** Pick a scope from the list it prints. Don't
  touch the code to get past it.
- **Opening the PR is not the end.** Run `gh pr merge --auto --squash` and turn on the Auto-fix
  monitor in the same turn. A PR left without an owner is the main reason PRs stall here.
- **The Auto-fix monitor can only bind to a PR from this session's folder.** A PR opened from a
  worktree of another repo is refused. Open it from a session in that repo, or let pr-shepherd
  own it.
- **A bot checklist comment is not a review thread.** pr-state counts it as unaddressed. Check
  `gh pr view <PR> --json reviewDecision,reviews` before you spend a turn on it.
