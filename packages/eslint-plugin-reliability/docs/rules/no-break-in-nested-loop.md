---
title: no-break-in-nested-loop
description: Disallow unlabeled `break` in nested loops and switches inside loops
tags: ['reliability']
category: quality
autofix: false
---

> **Keywords:** no-break-in-nested-loop, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

An unlabeled `break` leaves only the innermost loop or `switch`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Medium                                                                                                                                     |
| **Auto-Fix** | No                                                                                                                                         |
| **Category** | Reliability                                                                                                                                |
| **Same as**  | [`unicorn/no-break-in-nested-loop`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-break-in-nested-loop.md) |

## Examples

### ❌ Incorrect

```js
for (const row of rows) {
  for (const cell of row) {
    if (!cell) break;
  }
}
```

### ✅ Correct

```js
outer: for (const row of rows) {
  for (const cell of row) {
    if (!cell) break outer;
  }
}
```

## What is not reported

- Labeled jumps, single loops, and jumps in a new function.

## Options

`checkContinue` (default `false`) also reports unlabeled `continue`.

## Known False Negatives

- None known.

## When Not To Use It

Turn it off if `unicorn/no-break-in-nested-loop` already runs on the same files.
