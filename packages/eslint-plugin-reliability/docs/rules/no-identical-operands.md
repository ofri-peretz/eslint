---
title: no-identical-operands
description: Disallow the same operand on both sides of an operator, or twice in a logical chain.
tags: ['reliability', 'correctness', 'ai-generated-code']
category: quality
autofix: false
---

> **Keywords:** no-identical-operands, identical expressions, self comparison, duplicate operand, copy paste bug, ESLint rule, oxlint

<!-- @rule-summary -->

The same operand on both sides of an operator (`a.x === a.x`, `y - y`) or twice in a logical chain (`a || b || a`) gives a constant result, so the condition decides nothing. One side was almost always meant to name something else, a copy-paste slip that AI-written code repeats often. Also covers `unicorn/no-duplicate-logical-operands`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------ |
| **Severity** | High (a condition that decides nothing)                                                                            |
| **Auto-Fix** | None: only the author knows which side is wrong                                                                    |
| **Category** | Reliability                                                                                                        |
| **Same as**  | [`sonarjs/no-identical-expressions`](https://sonarsource.github.io/rspec/#/rspec/?search=no-identical-expressions) |

## Examples

### ❌ Incorrect

```js
if (a.id === a.id) {
} // meant b.id
const delta = end - end; // meant end - start
if (isReady && isReady) {
}
if (x > 0 && y > 0 && x > 0) {
}
```

### ✅ Correct

```js
if (a.id === b.id) {
}
const delta = end - start;
const square = x * x; // * and + are meaningful
if (x !== x) {
} // the NaN test
if (Math.random() === Math.random()) {
} // calls can differ
```

## What is not reported

- `+`, `*`, `**`, `<<`, `>>` and `>>>`: `x + x`, `x * x` and `1 << 1` are meaningful.
- `x !== x` and `x != x` on a plain identifier, the NaN test.
- The same test on the number an identifier converts to: `+a !== +a` and `+a === +a`. A member (`+a.b !== +a.b`) is still reported.
- Either NaN test under a type cast or `!`: `(a as unknown) !== (a as unknown)`.
- `v - v` on a plain identifier compared with `0` (`v - v !== 0`), the Infinity/NaN test.
- The last operand of a guard chain whose value is used: `it && it.Math === Math && it` evaluates to `it`. It is still reported as a test (`if`, `!`, a ternary condition).
- Operands that contain a call, `new`, `++`/`--`, an assignment, `await`, `yield`, or a function, object or array literal: two evaluations can differ.

## When Not To Use It

Turn it off if `sonarjs/no-identical-expressions` already runs on the same files.
