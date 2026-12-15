---
title: no-confusing-array-splice
description: Disallow `splice()` / `toSpliced()` calls that replace one element or insert before the last one.
tags: ['reliability', 'arrays']
category: quality
autofix: false
---

> **Keywords:** no-confusing-array-splice, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`arr.splice(i, 1, x)` replaces one element, which `arr[i] = x` or `arr.with(i, x)` says directly. `arr.splice(-1, 0, x)` inserts before the last element, not at the end, which is rarely what was meant. The rule reports both forms on `splice` and `toSpliced`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                            |
| **Auto-Fix** | No                                                                                                                                             |
| **Category** | Reliability                                                                                                                                    |
| **Same as**  | [`unicorn/no-confusing-array-splice`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-confusing-array-splice.md) |

## Examples

### ❌ Incorrect

```js
items.splice(index, 1, replacement);
items.splice(-1, 0, last);
const next = items.toSpliced(2, 1, value);
```

### ✅ Correct

```js
items[index] = replacement;
items.push(last);
const next = items.with(2, value);
```

## What is not reported

- A delete count other than a literal `0` or `1`, or more than one inserted item.
- A spread argument, or a receiver the source proves is not an array.

## Options

This rule has no options.

## Known False Negatives

- A delete count or start held in a `const` is not followed.

## When Not To Use It

Turn it off if `unicorn/no-confusing-array-splice` already runs on the same files.
