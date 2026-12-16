---
name: pr-wait
description: Use BEFORE you wait on a PR, its CI checks or its auto-merge (or say "waiting on CI", "queued", "will merge once green"). Tells a blocked PR (merge conflict, behind base, failing or stuck check) from one legitimately waiting, and long-polls in the background so you wake the moment it needs you.
---

# Don't wait on a PR that is blocked

Run this before every wait. `pr-blockers watch` wakes only when _all_ checks settle, so a DIRTY PR,
a check that failed early, or a run stuck in queue looks like "still waiting" for hours.

```bash
node .claude/skills/pr-wait/pr-wait.mjs [PR]        # one look: exit 0 green/merged, 1 act, 2 waiting, 3 error
```

- **1 (act):** it names each problem. Conflict or behind: merge `origin/main` into the branch (never
  rebase and force-push). Failing: it prints the run URL; read the log, fix the cause (`pr-blockers`
  distils it). Stuck or cancelled: `gh run rerun <id>` once, or cancel it.
- **2 (waiting):** it lists the pending checks and how long each has run. Now wait, as below.
- **0:** done.

## Waiting

Start the long poll with `run_in_background: true` (or Monitor), never a foreground `sleep` loop:

```bash
node .claude/skills/pr-wait/pr-wait.mjs <PR> --watch
```

It polls every 1 min for the first 10 min, then every 5, prints only when something changes, and
exits on the first verdict that is not "waiting": your cue to act. It costs one `gh pr view` per
tick, far under the 60% rate-limit budget.

Stuck threshold: 30 min by default. `--stuck-min 45`, or per workflow (the `Quality (Full) Gate`
runs long): `--stuck "Quality (Full) Gate=90,other=60"`.

After `gh pr create`: `gh pr merge --auto --squash`, one `pr-blockers watch` pass for review
threads, then this. Never on `chore(release)` or drafts. `node .claude/skills/pr-wait/self-check.mjs`
runs the fixtures (DIRTY, BEHIND, failing, stuck, pending, green, merged).
