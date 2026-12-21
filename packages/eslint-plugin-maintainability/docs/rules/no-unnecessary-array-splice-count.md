---
title: no-unnecessary-array-splice-count
description: Disallow .length or Infinity as the count argument of splice() and toSpliced().
tags: ['maintainability', 'redundancy']
category: quality
autofix: false
---

> **Keywords:** no-unnecessary-array-splice-count, splice, toSpliced, Infinity, length, ESLint rule, oxlint

<!-- @rule-summary -->

`arr.splice(i, arr.length)` and `arr.splice(i, Infinity)` remove everything from `i` to the end. Omitting the count does the same. The rule reports a count of `Infinity`, `Number.POSITIVE_INFINITY`, or the length of the same array, in `splice` (`deleteCount`) and `toSpliced` (`skipCount`) calls with two arguments.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                            |
| **Auto-Fix** | None                                                                                                                                                           |
| **Category** | Maintainability                                                                                                                                                |
| **Same as**  | [`unicorn/no-unnecessary-array-splice-count`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-array-splice-count.md) |

## Examples

### ❌ Incorrect

```js
items.splice(1, items.length);
items.splice(1, Infinity);
```

### ✅ Correct

```js
items.splice(1);
```

## Options

This rule has no options.

## What is not reported

- Calls with one argument or with three or more.
- Counts that are not the receiver's own `.length` (`a.splice(1, b.length)`), not `Infinity` or `Number.POSITIVE_INFINITY`, or not plain member reads.
- Calls through computed, optional or private members.

## Known False Negatives

- The rule does not check that the receiver is an array: any object with a `splice` method and a `length` property is treated the same way.
- A count that is `Infinity` through a variable (`const n = Infinity; a.splice(1, n)`) is not reported.

## When Not To Use It

Turn it off if `unicorn/no-unnecessary-array-splice-count` already runs on the same files.
