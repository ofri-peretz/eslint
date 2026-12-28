---
title: prefer-array-last-methods
description: 'Prefer `.findLast()` and `.reduceRight()` over reversing an array first.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-array-last-methods, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `.findLast()` and `.reduceRight()` over reversing an array first.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                                                    |
| **Auto-Fix** | ✅ Fixable when there are no comments and `reduce` has an inline callback with at most two parameters                                          |
| **Category** | Modernization                                                                                                                                  |
| **Same as**  | [`unicorn/prefer-array-last-methods`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-last-methods.md) |

## Rule Details

Prefer `.findLast(fn)` over `.toReversed().find(fn)` and over `.reverse().find(fn)` on a fresh array, and `.reduceRight(fn)` over `.toReversed().reduce(fn)`. `.reverse()` mutates, so it is only reported when the receiver is a fresh array (a literal or the result of `slice`, `map`, `filter`, `concat`, `Array.from`…). `findIndex`/`indexOf` are not reported: their indexes count from the other end. It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```js
const a = xs.toReversed().find((x) => x > 1);
const b = xs.toReversed().reduce((p, c) => p + c, 0);
```

### ✅ Correct

```js
const a = xs.findLast((x) => x > 1);
const b = xs.reduceRight((p, c) => p + c, 0);
```

## Options

This rule has no options.

## When Not To Use It

Turn it off if `unicorn/prefer-array-last-methods` already runs on the same files, or when you target runtimes without `findLast` (before Node 18).

## Known False Negatives

- `.reverse().find(f)` on a named array: `reverse()` mutates it, so removing it would change behaviour.
- `.toReversed().findIndex(f)` and `.indexOf(v)`: the index is counted from the other end, so there is no one-to-one replacement.
- `.slice().reverse()` is only reported through its `.reverse()` call on a fresh array.
