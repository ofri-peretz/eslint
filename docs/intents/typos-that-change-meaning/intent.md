---
slug: typos-that-change-meaning
opened: 2026-12-06
packages:
  - eslint-plugin-reliability
  - oxlint-plugin-reliability
cases:
  - ILB-0218
  - ILB-0219
  - ILB-0220
  - ILB-0221
  - ILB-0222
---

# Intent — a one-character slip that still parses must not ship

> Stage 1 artifact. Opened from the unicorn and sonarjs gap list
> ([`../quality-rule-gap/gap-list.md`](../quality-rule-gap/gap-list.md)), ranks 1–5.

**Status:** review · **Opened:** 2026-12-06 · **Owner:** @ofri-peretz

---

## What is wanted

Five rules in `eslint-plugin-reliability`, on in `recommended`, each for a slip that
parses, type-checks and does something other than what was written:

| Rule                                | Catches                         | Competitor                                                              |
| ----------------------------------- | ------------------------------- | ----------------------------------------------------------------------- |
| `no-identical-operands`             | `a.x === a.x`, `a && a`         | sonarjs/no-identical-expressions, unicorn/no-duplicate-logical-operands |
| `no-combined-case-values`           | `case a, b:`, `case a \|\| b:`  | sonarjs/comma-or-logical-or-case                                        |
| `no-transposed-assignment-operator` | `x =+ y`, `x =- y`, `x =! y`    | sonarjs/non-existent-operator                                           |
| `no-overwritten-increment`          | `x = x++`                       | sonarjs/no-useless-increment                                            |
| `no-unthrown-error`                 | `new FooError()` as a statement | sonarjs/no-unthrown-error                                               |

The names say what the rule catches; `meta.interop.nativeEquivalent` records the
competitor id.

## Why now

These are the five highest-ranked gaps against unicorn and sonarjs: each is a defect,
not a style, and each is a slip an AI edit or a copy-paste makes as easily as a person.
A user who switches to our plugins from sonarjs loses all five today.

## Constraints

- Structural only: no type information (the gap list excludes type-aware rules).
- `ns['member']` is read like `ns.member` (`check:computed-keys`).
- Zero false positives on the repo's own code and the corpus; a pure-expression check
  keeps `f() === f()` and `Math.random() === Math.random()` silent.
- Runs on ESLint and oxlint (`interop.runtimes`).

## Success criteria

- ILB-0218 to ILB-0222 report; each rule's valid cases stay silent.
- `check:computed-keys`, mutation baseline and fidelity models pass.
- sonarjs and unicorn coverage in `gap-list.md` rises by the mapped ids.
