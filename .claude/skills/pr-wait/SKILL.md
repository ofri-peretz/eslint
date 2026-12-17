---
name: pr-wait
description: Use BEFORE waiting on a PR, its CI or auto-merge, or on a background command (hook, push, test run). Tells blocked or stalled from legitimately waiting; long-polls in the background.
---

# Don't wait on a PR that is blocked

Run this before every wait. `pr-blockers watch` wakes only when _all_ checks settle, so a DIRTY PR,
a check that failed early, or a run stuck in queue looks like "still waiting" for hours.

```bash
node .claude/skills/pr-wait/pr-wait.mjs [PR]        # one look: exit 0 green/merged, 1 act, 2 waiting, 3 error
```

- **1 (act):** it names each problem. Conflict or behind: merge `origin/main` into the branch (a merge, not a rebase). Failing: it prints the run URL; read the log, fix the cause (`pr-blockers`
  distils it). Stuck or cancelled: `gh run rerun <id>` once, or cancel it.
- **2 (waiting):** it lists the pending checks and how long each has run. Now wait, as below.
- **0:** done.

## Waiting

Start the long poll with `run_in_background: true` (or Monitor), never a foreground `sleep` loop:

```bash
node .claude/skills/pr-wait/pr-wait.mjs <PR> --watch
# right after a push add: --sha $(git rev-parse HEAD)  (exit 2 until the PR head is that commit and has checks; implied when no PR arg)
```

It polls every 1 min for the first 10 min, then every 5, prints only when something changes, and
exits on the first verdict that is not "waiting": your cue to act. It costs one `gh pr view` per
tick, far under the 60% rate-limit budget.

Stuck threshold: 30 min by default. `--stuck-min 45`, or per workflow (the `Quality (Full) Gate`
runs long): `--stuck "Quality (Full) Gate=90,other=60"`.

After `gh pr create`: `gh pr merge --auto --squash`, one `pr-blockers watch` pass for review
threads, then this. Skip auto-merge for `chore(release)` and drafts. `node .claude/skills/pr-wait/self-check.mjs`
runs the fixtures (DIRTY, BEHIND, failing, stuck, pending, green, merged).

## Waiting on a local command

A lefthook push, a Claude hook or a test run can stall (no CPU, hours) or finish while a child keeps
the pipe open. Take its pid (`$!`, or `pgrep -f`) and poll it in the background the same way:

```bash
node .claude/skills/pr-wait/proc-wait.mjs <pid> --watch   # --stall-min 5, --max-min 20
```

Exit 0 exited, 1 stalled, 2 progressing. Stalled means no CPU progress in the whole tree, wall-clock
over the limit, or the parent exited with children alive. It prints the tree (`*` marks the idle
processes) and the `kill -TERM <pid>` candidates, and kills nothing: other sessions share this
machine, so signal only a process you started.
