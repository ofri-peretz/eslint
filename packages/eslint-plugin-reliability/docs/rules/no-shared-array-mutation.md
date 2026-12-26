---
title: no-shared-array-mutation
description: Disallow using the result of `sort()` or `reverse()` on an array that someone else owns.
tags: ['reliability', 'arrays']
category: quality
autofix: false
---

> **Keywords:** no-shared-array-mutation, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`sort()` and `reverse()` change the array in place and return it. When the result is used, the array is usually a parameter, a module constant or a field, and the caller's data changes without notice. The rule reports a used result on an array that is not provably fresh. A bare statement states in-place intent and is not reported.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | High                                                                                                                                                                                                                                                 |
| **Auto-Fix** | No                                                                                                                                                                                                                                                   |
| **Category** | Reliability                                                                                                                                                                                                                                          |
| **Same as**  | [`unicorn/no-array-sort`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-array-sort.md), [`unicorn/no-array-reverse`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-array-reverse.md) |

## Examples

### ❌ Incorrect

```ts
function top(items: number[]) {
  return items.sort((a, b) => b - a)[0];
}
```

### ✅ Correct

```ts
function top(items: number[]) {
  return items.toSorted((a, b) => b - a)[0];
}
```

## What is not reported

- `items.sort();` as a statement.
- `[...items].sort()`, `items.slice().sort()`, `Array.from(x).sort()`, `Object.keys(o).sort()`.
- A local array built in the same function.
- A receiver the source or types do not prove to be an array.

## Options

This rule has no options.

## Known False Negatives

- A shared array reached through a field or an untyped value is not reported.
- A local that only ever holds the result of a call (`const v: number[] = load()`) is treated as owned, because a call result carries no evidence of being shared.

## When Not To Use It

Turn it off if you target runtimes without `toSorted` and `toReversed`, or if `unicorn/no-array-sort` and `unicorn/no-array-reverse` already run on the same files.
