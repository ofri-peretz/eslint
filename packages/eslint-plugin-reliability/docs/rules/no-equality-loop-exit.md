---
title: no-equality-loop-exit
description: Disallow `==` / `!=` as the exit test of a `for` loop that steps its counter.
tags: ['reliability', 'loops', 'logic']
category: quality
autofix: false
---

> **Keywords:** no-equality-loop-exit, for loop, termination, equality, infinite loop, ESLint rule, oxlint

<!-- @rule-summary -->

`for (let i = 0; i !== 10; i += 3)` never stops: `i` goes 9, 12, 15 and never equals 10. An equality exit test only works when the counter is certain to land on the bound. The rule reports a `for` whose test compares its stepped counter with `==`, `!=`, `===` or `!==`, unless the loop provably steps by one toward a literal bound.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                |
| **Auto-Fix** | No                                                                                                    |
| **Category** | Reliability                                                                                           |
| **Same as**  | [`sonarjs/no-equals-in-for-termination`](https://sonarsource.github.io/rspec/#/rspec/S888/javascript) |

## Examples

### ❌ Incorrect

```js
for (let i = 0; i !== 10; i += 3) {}
for (let i = 1; i != 10; i++) {
  if (skip(i)) i++; // the body can jump past 10
}
```

### ✅ Correct

```js
for (let i = 0; i < 10; i += 3) {}
for (let i = 1; i !== 10; i++) {} // steps by one from 1 up to 10
for (let node = head; node !== null; node = node.next) {}
```

## What is not reported

- A counter stepped by exactly 1 (`i++`, `i--`, `i += 1`, `i -= 1`) from a literal number start toward a literal number bound in the right direction, and never referenced in the body.
- A step picked from the two ends of the range: `const step = a < b ? 1 : -1; for (let i = a; i !== b; i += step)`. `a` and `b` are identifiers or literals, neither they nor `i` is written in the body, and the sign must point at `b`.
- Loops whose test does not compare the stepped counter, such as `node !== null` stepped by `node = node.next`.
- Loops with no test or no update clause, and updates that are not `++`, `--`, `+=` or `-=`.

## Options

This rule has no options.

## Known False Negatives

- A bound held in a variable (`i !== n`) is reported even when the loop could only ever land on it; rewrite it with `<` to make that obvious.
- With a step picked from the range ends, ends that are not a whole number apart (`a = 0`, `b = 2.5`) do skip past `b`, and are not reported.

## When Not To Use It

Turn it off if `sonarjs/no-equals-in-for-termination` already runs on the same files.
