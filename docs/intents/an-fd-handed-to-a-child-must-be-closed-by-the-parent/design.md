**Accepted:** night loop, under the owner's delegation of 2026-11-26

# Design — a log fd opened for a child's `stdio` is closed in the parent

Intent: [`intent.md`](./intent.md). **Status:** accepted.

---

## Requirements

- **R1** `reliability/no-unclosed-spawn-log-fd` reports `const fd = openSync(...)` when `openSync`
  resolves to `fs`/`node:fs`, `fd` sits directly in the `stdio` array of a `spawn`, `spawnSync` or
  `fork` call that resolves to `child_process`/`node:child_process`, and no other reference to `fd`
  can close it.
- **R2** Silent when any other reference could close the fd: an argument to any call
  (`closeSync(fd)`, `fs.close(fd)`, `track(fd)`), a return, a property or array value, an export, a
  reassignment. Only comparisons, unary operators and `if`/ternary tests count as inert.
- **R3** Provenance by `resolveModuleBinding` (devkit): named, default, namespace imports,
  `require('fs')`, destructured `require`, `require('fs').openSync(...)`. A name match alone is not
  evidence.
- **R4** Severity `warn`, CWE-775; registered in the plugin, not in `recommended`.

## Design

One file, `packages/eslint-plugin-reliability/src/rules/reliability/no-unclosed-spawn-log-fd.ts`,
on `VariableDeclarator`: resolve the init's callee, then walk `getDeclaredVariables(node)[0].references`.
A reference is the stdio use when its parent is an `ArrayExpression` that is the value of a `stdio`
property (`objectKeyName`) of an `ObjectExpression` that is a direct argument of a resolved spawn
call. Report on the declarator's id once.

Registered in `src/index.ts` (flat and `reliability/` names), docs page
`docs/rules/no-unclosed-spawn-log-fd.md`, changeset, and the generated registries the new-rule gates
require (rule manifest, type-awareness scan, oxlint shims/aliases, docs `.mdx`, READMEs).

## Verification

| Criterion                                                                            | Check                                                                                                            | State                                                                         |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| 1. Chorus#658 and huashu#24 before report, after do not; escape and `finally` do not | `npx vitest run --config vitest.config.mts src/rules/reliability/no-unclosed-spawn-log-fd.test.ts` in the plugin | **Met** in this PR: 50 tests, 100% coverage; with the report removed, 14 fail |
| 2. 7 leaking + 3 closing sampled files reconstructed                                 | same test file, a `sampled` block                                                                                | Next PR                                                                       |
| 3. Fidelity model `reliability/no_unclosed_spawn_log_fd`, 0 divergences              | `npm run fidelity -- reliability/no_unclosed_spawn_log_fd`                                                       | Next PR                                                                       |
| 4. Corpus run, hit count and hand-read precision, before `recommended`               | `npm run corpus` over the benchmark app set                                                                      | Next PR                                                                       |

## Risks

- Precision over recall: any unknown use silences the rule, so a leak followed by `log(fd)` is
  missed. Accepted; the intent sets `warn` because 3 of the 7 sampled leaks are short scripts.
- `spawnSync` blocks, but the parent's fd still stays open after it returns; kept in scope.

## Rejected alternatives

- **Hand-rolled import resolution.** Written first, then replaced by devkit
  `resolveModuleBinding`, which already covers every spelling and is shared with the security
  rules.
- **Placing it in `node-security` beside `detect-child-process`.** That rule answers an injection
  question; a descriptor leak is not attacker-reachable (intent, Affected users).
- **An autofix inserting `closeSync(fd)`.** Where it goes depends on whether the child is awaited;
  at most a suggestion later (intent, open question 2).

- Tagging it `node` in the scope manifest: eslint-plugin-reliability allows only `universal`
  (scope-audit I2). The rule gates itself on a `child_process` import, so it is inert off Node.

## Out of scope

- `exec`, `execSync`, `execFile`, `execFileSync`: they do not detach; the leak is bounded by the
  call (intent, open question 1, default taken).
- Options objects built outside the call, and fds held in `let` that is reassigned.
