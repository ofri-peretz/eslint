---
title: no-array-sort-for-min-max
description: Disallow sorting an array only to read its minimum or maximum
tags: ['reliability']
category: quality
autofix: false
---

> **Keywords:** no-array-sort-for-min-max, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

Sorting an array to read one end does `O(n log n)` work and, with `sort`, reorders the caller's array.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                                                         |
| **Auto-Fix** | No                                                                                                                                             |
| **Category** | Reliability                                                                                                                                    |
| **Same as**  | [`unicorn/no-array-sort-for-min-max`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-array-sort-for-min-max.md) |

## Examples

### ❌ Incorrect

```js
const smallest = prices.sort((a, b) => a - b)[0];
```

### ✅ Correct

```js
const smallest = Math.min(...prices);
```

## What is not reported

- Non-numeric elements, non-array receivers, and a `sort` whose new order is read later.

## Options

This rule has no options.

## Known False Negatives

- A comparator passed by name, or comparing a property (`a.price - b.price`).

## When Not To Use It

Turn it off if `unicorn/no-array-sort-for-min-max` already runs on the same files.
