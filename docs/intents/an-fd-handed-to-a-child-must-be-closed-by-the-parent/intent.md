---
slug: an-fd-handed-to-a-child-must-be-closed-by-the-parent
opened: 2026-12-13
packages:
  - eslint-plugin-reliability
  - oxlint-plugin-reliability
cases: []
---

# Intent — a log fd opened for a child's `stdio` is closed in the parent

> Stage 1 artifact. Opened from the 2026-12-13 harvest
> (`adoption-campaign/RULE-CANDIDATES.md`, lane 557): the one pattern in 110
> manual fixes that is not yet a rule and reaches two fixes.

**Status:** approved · **Opened:** 2026-12-13 · **Owner:** @ofri-peretz

---

## What is wanted

A proposed rule, `no-unclosed-spawn-log-fd`, in `eslint-plugin-reliability`,
reports `const fd = fs.openSync(...)` (or `openSync` imported from `fs` or
`node:fs`) where `fd` is passed in the `stdio` array of a `spawn`, `spawnSync`
or `fork` call, and the parent never closes it (`closeSync(fd)`, `fs.close(fd)`).
The child inherits its own copy of the descriptor; the parent's copy stays open
for the life of the process. Severity `warn`: a leak, not a crash. The fix is a
`closeSync(fd)` after the spawn returns, or a `finally`.

## Why now

- Two merged fixes: Chorus-AIDLC/Chorus#658 and alchaincyf/huashu-chrome#24.
  Both added the missing `closeSync` after handing a log fd to a detached child.
- Code search (`"stdio: ['ignore', out, out]" openSync`) returns 2808 keyword
  hits. That is an upper bound, not a count of leaks.
- 10 sampled hits read by hand: 7 open an fd for `stdio` and never close it
  (mockserver-monorepo, natively-cluely, DeepScientist, agnes-video-generator,
  Codync x2, typicode/minihost); 3 close it (sigmap, expo/exact, huashu after
  the fix). Only about 4 of the 7 sit in a long-lived parent where the leak
  accumulates; the rest are short dev scripts that exit anyway. That is why the
  severity is `warn` and not `error`.

## Affected users and systems

`eslint-plugin-reliability`, its oxlint alias, the rule's docs page and the
generated docs site pages. Plugin choice: `reliability`, because the harm is a
descriptor leak in a long-running parent (CWE-775), not an attacker-reachable
weakness. `node-security` already owns the neighbouring `detect-child-process`
(injection), which is a different question; the design records why a leak does
not belong beside it.

## Constraints

- Provenance is resolved, not guessed: the binding is the result of a
  `openSync` call that resolves to `fs`/`node:fs`, and the `stdio` property sits
  in the options of a call that resolves to `child_process`/`node:child_process`.
  A name match alone is not evidence.
- Silent when the fd escapes: returned, stored on a property, or passed to any
  other function (it may close it). Silent when any `closeSync(fd)` or
  `fs.close(fd)` references the same binding, in a `finally` or not.
- The same bar as `require-emitter-error-handler`: syntactic, per-file, no type
  information required.
- Ships at `warn`; it does not join an `error`-level preset.

## Success criteria

- RuleTester: the Chorus#658 and huashu#24 shapes before their fixes report; the
  same shapes after the fix do not; an escaping fd and a `finally` close do not.
  _Met, night loop 2026-12-14: 50 tests, 14 fail with the report removed._
- The 7 leaking and 3 closing sampled files above are reconstructed as cases;
  all 7 report, none of the 3 do.
- Fidelity model `reliability/no_unclosed_spawn_log_fd` passes with 0
  divergences.
- A corpus run over the benchmark app set, hit count and hand-read precision in
  the PR before it joins `recommended`.

## Open questions

- Does a `fs.openSync` fd passed as `stdio` to `execFileSync` and `exec` matter?
  Default: no, those do not detach and the leak is bounded by the call.
- Should the autofix insert `closeSync(fd)`? Default: no, a suggestion only,
  since the right place depends on whether the child is awaited.
