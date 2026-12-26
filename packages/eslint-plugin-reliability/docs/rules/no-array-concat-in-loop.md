---
title: no-array-concat-in-loop
description: Disallow `acc = acc.concat(x)` on an array that started empty outside the loop.
tags: ['reliability', 'arrays', 'performance']
category: quality
autofix: false
---

> **Keywords:** no-array-concat-in-loop, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`acc = acc.concat(x)` inside a loop copies the whole accumulator on every pass, so the loop is quadratic. Push to the array instead. The rule reports `concat` when `acc` is a `let` or `var` initialised to `[]` outside the nearest loop.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Medium                                                                                                                                     |
| **Auto-Fix** | No                                                                                                                                         |
| **Category** | Reliability                                                                                                                                |
| **Same as**  | [`unicorn/no-array-concat-in-loop`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-array-concat-in-loop.md) |

## Examples

### ❌ Incorrect

```ts
let all = [];
for (const part of parts) {
  all = all.concat(part);
}
```

### ✅ Correct

```ts
const all = [];
for (const part of parts) {
  all.push(...part);
}
```

## What is not reported

- An accumulator declared inside the loop body.
- A string accumulator, an accumulator that does not start as `[]`, and a `concat` assigned to a different variable.
- An assignment inside a callback: a function boundary ends the loop.

## Options

This rule has no options.

## Known False Negatives

- An accumulator that starts as a call result or a non-empty array is not reported.

## When Not To Use It

Turn it off if `unicorn/no-array-concat-in-loop` already runs on the same files.
