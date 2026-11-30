# Design — every Interlace session starts under 45k tokens

Intent: [`intent.md`](./intent.md). **Status:** built, except the 45k target and the pre-checks.
The owner asked on 2026-11-29 for the optimisation to be done ("ok so lets optimize whatever we
need"). Every change here is user-level config, not repo code, so this file records what was
changed and measured, not a diff.

---

## Requirements

- R1. Fixed context in eslint under 45,000 tokens, median of 3.
- R2. A Snappy repo session keeps every skill and MCP server it had.
- R3. `pr-shepherd` and `gmail-tagging` start at least half as many sessions a week, with no missed work.
- R4. No two heavy scheduled tasks start within 15 minutes of each other between 22:00 and 07:00.

## Design

Measured with the intent's command, three runs each, in `eslint/` on 2026-11-29:

| Step                                                              | Median fixed tokens |
| ----------------------------------------------------------------- | ------------------: |
| Before (2026-11-29)                                               |              57,561 |
| Snappy skills scoped out, and `MEMORY.md` from 16 KB down to 6 KB |              50,505 |
| Two unused claude.ai connectors turned off                        |              49,282 |

**R1, skills.** Each Interlace checkout gets a `skillOverrides` block in its gitignored
`.claude/settings.local.json`. It sets the 46 Snappy skills and commands to `"off"` (the `snappy-*`
set, `approval-poll`, `billing-map`, `incident-rca`, `templates:*` and the rest). That covers 51
checkouts: `~/repos/ofriperetz.dev`, every git checkout directly under it, and
`~/repos/subagent-gateway`. The skills stay at user level, so Snappy folders are untouched. Overrides
also hide `~/.claude/commands` entries (checked). `autopilot-night` stays on because Interlace uses it.

**R1, memory.** eslint's `MEMORY.md` is now a grouped index of one line per topic, under 6 KB, with
every memory file still linked.

**R1, MCP.** `claude.ai Meetings` and `claude.ai Claude Data` are added to `disabledMcpServers` for
all 118 Interlace project keys in `~/.claude.json`. Gmail and Calendar stay on because scheduled tasks
call them.

**R2.** In `~/repos/account-service` the snappy skills are still listed. No Snappy folder's settings or
MCP list was edited.

**R3. Not feasible as written.** A scheduled task here is a full Claude session from its first token.
The scheduled-tasks app has no shell hook that runs before the session and can cancel it. A "guard"
in the task's `SKILL.md` runs after the fixed context has been paid. The cost per run can still be
cut by firing less often (for example `gmail-tagging` every 30 minutes instead of 10) or by running on
a cheaper model. Both change what the task does, so they are the owner's call (Owner steps).

**R4.** `burgee-fp-fn-sweep` moved from 06:17 to 02:20, and `nestjs-release-reconciler` from 06:23
to 04:20 every third day. `article-release-queue` stays at 06:00 Mon/Thu (it fires about 06:11). The
night loop fires at about :53 each hour, so the nearest heavy start is 18 minutes away or more.
`weekly-cleanup.sh` (03:30) is a shell script, not a session. `pr-shepherd` runs every 30 minutes and
does no install or test work, so it does not count as heavy.

## Verification

| Requirement | Check                                                                   | Result                          |
| ----------- | ----------------------------------------------------------------------- | ------------------------------- |
| R1          | The intent's `claude -p … --output-format json` command, 3 runs, median | 49,282. **Not met** (4.3k over) |
| R2          | Skill list in `~/repos/account-service` before and after                | Unchanged                       |
| R3          | Session count from `list_task_runs` over a week                         | Not built                       |
| R4          | Cron list from `list_scheduled_tasks`                                   | Met                             |

## Owner steps

The remaining 4.3k tokens are mostly context that plugins inject at session start, and those plugins
are the owner's choice:

- `superpowers` injects its full `using-superpowers` skill into every session.
- `ponytail` injects its full mode text on every session start.
- `subagent-gateway` lists its agents and adds a prompt hook.

Turning one of them off in Interlace folders, or trimming what its hook injects, is the next cut.
Measure it with the same command. R3 needs a decision on run frequency or model for `gmail-tagging`
and `pr-shepherd`.

## Rejected alternatives

- **Deleting the Snappy skills, or moving them into each Snappy repo.** Snappy sessions must keep
  them, and per-repo copies would drift from `agents-sync`. Overrides on the Interlace side leave the
  Snappy side as it was.
- **A pre-check written into each task's `SKILL.md`.** It runs inside the session, after the fixed
  context has been paid, so it saves nothing.
- **The headroom proxy.** Rejected in the intent: it broke the prompt-cache prefix.

## Out of scope

- The size of Claude Code's own system prompt and built-in tools: the 38,290-token floor.
