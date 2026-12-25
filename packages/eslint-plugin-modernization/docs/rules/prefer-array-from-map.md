---
title: prefer-array-from-map
description: 'Prefer the mapping argument of `Array.from()` over a following `.map()`.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-array-from-map, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer the mapping argument of `Array.from()` over a following `.map()`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                                              |
| **Auto-Fix** | ✅ Fixable when the callback is inline with at most two parameters (the third `map` argument, the array, does not exist in `Array.from`) |
| **Category** | Modernization                                                                                                                            |
| **Same as**  | [`unicorn/prefer-array-from-map`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-from-map.md)   |

## Rule Details

Prefer `Array.from(iterable, mapper)` over `Array.from(iterable).map(mapper)`. It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```js
const a = Array.from(set).map((x) => x * 2);
```

### ✅ Correct

```js
const a = Array.from(set, (x) => x * 2);
```

## Options

This rule has no options.

## When Not To Use It

Turn it off if `unicorn/prefer-array-from-map` already runs on the same files.

## Known False Negatives

- `[...iterable].map(fn)` (see `unicorn/prefer-spread` for the other direction).
- Callbacks that use the third `map` argument are reported but never fixed.
- Mappers that depend on `thisArg`.
