---
slug: ws-message-and-origin-are-not-authorized
opened: 2026-11-30
packages:
  - eslint-plugin-node-security
  - oxlint-plugin-node-security
cases:
  - ILB-0214
  - ILB-0215
  - ILB-0216
  - ILB-0217
---

# Intent — a ws server that trusts the message or an unanchored Origin is reported

**Status:** review · **Opened:** 2026-11-30 · **Owner:** @ofri-peretz

## What is wanted

Two rules in `eslint-plugin-node-security`, one per protocol-ctf lab finding:

- `require-ws-message-authorization` (CWE-639) reports a `ws` message handler that serves or changes a record chosen by the message with no check of that key against the connection's user (lab ws-1: `join staff` leaks the staff room to a guest).
- `no-unanchored-ws-origin-check` (CWE-1385) reports an Origin allowlist regex in a WebSocket handshake with an alternative missing `^` or `$` (lab ws-2: `https://console.corp.local.attacker.example` passes).

## Why now

security-research ROADMAP §4: every finding becomes a rule. Both labs are listed in `security-research/scripts/lab-expectations.json` with `rootCauseRule: null`.

## Affected users and systems

Node.js servers built on `ws`: chat, collaboration and admin consoles. Both rules ship in `strict`, not `recommended`, on ESLint and oxlint.

## Constraints

- A `ws` server is proven by import provenance, never by spelling.
- No type information.
- No new dependency.

## Success criteria

- The verbatim lab servers (`benchmarks/corpus/CWE-639/vulnerable`, `benchmarks/corpus/CWE-1385/vulnerable`) each get exactly one report, and the fixed variants get none (ILB-0214..0217).
- Rule tests pass under both ESLint and oxlint RuleTesters.

## Open questions

- Following message handlers passed by reference and servers built in another file is left for a later rule version.
