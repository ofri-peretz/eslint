# Design — five rules for slips that still parse

Intent: [`intent.md`](./intent.md). **Status:** review.

---

## Requirements

- R1 `no-identical-operands` reports a binary comparison, `-`, `/`, `%`, `^`, `&`, `|`,
  `instanceof` or `in` whose two sides are the same pure expression, and a logical chain
  that repeats an operand. A side with a call, `new`, update, assignment, `await`,
  `yield`, function, class, object or array literal is not pure and is skipped.
  `x !== x` (the NaN test) is allowed.
- R2 `no-combined-case-values` reports a `case` test that is a sequence expression or a
  `||`/`&&` expression, except in `switch (true)` and `switch (false)`, where each
  `case` is a condition by design.
- R3 `no-transposed-assignment-operator` reports an `=` (assignment or initialiser)
  followed with no space by a unary `+`, `-` or `!`, when whitespace precedes the `=`
  (`x =+ y`, not `x = +y` and not `x=-1`).
- R4 `no-overwritten-increment` reports `x = x++` and `x = x--` when both sides name the
  same identifier or static member path; the fix keeps the update.
- R5 `no-unthrown-error` reports an expression statement that is `new X()` where `X` ends
  in `Error` or `Exception`; the suggestion adds `throw`.

## Design

One file per rule under `packages/eslint-plugin-reliability/src/rules/reliability/`,
each a `createRule` with `formatLLMMessage`. Member keys read through the devkit's
`propertyName`, so `o.k`, `o['k']` and ``o[`k`]`` are one key and a dynamic key is
no key.

## Verification

`npx vitest run` in `packages/eslint-plugin-reliability` (100% coverage gate); the
registry cases ILB-0218 to ILB-0222; `npm run fidelity -- reliability/<model>` for each
Quint model; `npm run check:computed-keys`.

## Rejected alternatives

- Copying the competitor's rule names. Our names say what the rule catches; the match is
  data in `interop.nativeEquivalent`.
- One rule for all five slips. Each has its own message, fix and off switch.

## Out of scope

The other fifteen top-20 gaps; they ship in later PRs from the same gap list.
