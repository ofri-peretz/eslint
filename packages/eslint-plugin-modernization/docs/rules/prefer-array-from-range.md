---
title: prefer-array-from-range
description: 'Prefer `Array.from({ length })` over spreading `Array(n).keys()` to build a range.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-array-from-range, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `Array.from({ length })` over spreading `Array(n).keys()` to build a range.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Warning (modern JavaScript)                                                                                                                |
| **Auto-Fix** | ✅ Fixable when the length is provably a number                                                                                            |
| **Category** | Modernization                                                                                                                              |
| **Same as**  | [`unicorn/prefer-array-from-range`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-from-range.md) |

## Rule Details

Prefer `Array.from({ length: n }, (_, index) => index)` over `[...Array(n).keys()]` and `Array.from(Array(n).keys())`. The length must be provably a number (a literal, `.length`, arithmetic or a `number` type). It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```js
const a = [...Array(5).keys()];
const b = Array.from(Array(xs.length).keys());
```

### ✅ Correct

```js
const a = Array.from({ length: 5 }, (_, index) => index);
```

## Options

This rule has no options.

## When Not To Use It

Turn it off if `unicorn/prefer-array-from-range` already runs on the same files.

## Known False Negatives

- `[...Array(n).keys()]` where `n` is an untyped plain identifier (it may be a non-number, and `Array("3")` is a different array).
- `Array.apply(null, Array(5)).map(...)` and `_.range(5)`.
