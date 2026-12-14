# Design — an emitter with no error listener is a crash the plugin can name

**Accepted:** night loop, under the owner's delegation of 2026-11-26

Intent: [`intent.md`](./intent.md). **Status:** shipped.

Written after the build: the rule shipped in #1712 (2026-11-24) while this
intent stayed `draft`. This file records what was built and the checks that
prove each criterion, measured again on 2026-12-14.

---

## Requirements

- **R1** A ClientRequest or ChildProcess from `http.request`/`get`,
  `https.request`/`get`, `child_process.spawn` or `fork`, resolved by import
  provenance and never given an `'error'` listener, is reported.
  _Built:_ `require-emitter-error-handler` (CWE-248) in
  `packages/eslint-plugin-node-security/src/rules/require-emitter-error-handler/`.
- **R2** Both real crashes report (ILB-0185 parse-server `createFile`,
  ILB-0186 Eleventy `spawnAsync`); `exec`/`execFile` stay silent (ILB-0187),
  because Node listens for `'error'` inside both.
- **R3** `Readable.fromWeb(x).pipe(dest)` reports the source in
  `require-stream-error-handler`.
  _Built:_ `Readable`/`Writable`/`Duplex.fromWeb` count as stream constructors.
- **R4** Silent when the emitter escapes (returned, stored, passed on); the
  docs name that ceiling.

## Design

A separate rule, not an extension of `require-stream-error-handler`: that rule
is triggered by a `.pipe()` and matches stream constructors by name, so neither
crash was reachable by it. The new rule resolves the callee through its import
(`node:http`, `http`, `node:https`, `https`, `node:child_process`,
`child_process`), follows the returned binding in its scope, and reports when no
`.on('error')`/`.once('error')`/`addListener('error')` reaches it and it does not
escape. Type-unaware, no option. In `strict`, not in `recommended`.

## Verification

| Criterion                                  | Check                                                                                                                                                                                                                     | Result (2026-12-14)                                      |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| ILB-0185, ILB-0186 report; ILB-0187 silent | `cd packages/eslint-plugin-node-security && npx vitest run src/rules/require-emitter-error-handler --coverage.enabled=false` (the `FN: parse-server` and `FN: Eleventy` invalid cases, the `exec`/`execFile` valid cases) | 123/123 passed                                           |
| Fidelity model, 0 divergences              | `npm run fidelity -- node-security/require_emitter_error_handler`                                                                                                                                                         | 240/240 inputs (model grew from 216), TP 687, FP 0, FN 0 |
| Mutation score recorded                    | #1712 body; `.agent/mutation-baseline.json`                                                                                                                                                                               | 100%, 0 survivors                                        |
| Corpus hit count recorded                  | #1712 body, `scripts/corpus-scan.ts` 8 pinned repos                                                                                                                                                                       | 3 hits, all read in code as true positives (Shopify/cli) |

## Rejected alternatives

- **Extend `require-stream-error-handler`.** It starts from `.pipe()` and
  spells constructors; a `spawn` with only a `close` listener has neither.
- **Report `exec`/`execFile`.** Node attaches its own `'error'` listener inside
  both, so the crash the report would claim cannot happen (ILB-0187).
- **Put it in `recommended` now.** The corpus scan only runs recommended
  presets, so it cannot have measured a rule that is not in one.

## Out of scope

- Promotion to `recommended`: waits for a corpus run with no false positive
  read in code (the intent's open question).
- Emitters that escape the function: silent by design (R4).
