---
title: prefer-array-iterable-methods
description: 'Prefer iterating an array directly, or through `.keys()`, over `.entries()` when one binding is unused.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-array-iterable-methods, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer iterating an array directly, or through `.keys()`, over `.entries()` when one binding is unused.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Warning (modern JavaScript)                                                                                                                            |
| **Auto-Fix** | ✅ Fixable when there are no comments, defaults or rest elements                                                                                       |
| **Category** | Modernization                                                                                                                                          |
| **Same as**  | [`unicorn/prefer-array-iterable-methods`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-iterable-methods.md) |

## Rule Details

Prefer `for (const v of arr)` or `for (const i of arr.keys())` over `for (const [i, v] of arr.entries())` when the index or the value is never read. Only arrays are checked: `Map#entries()` and `Set#entries()` are left alone. It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```js
const xs = [1, 2];
for (const [, v] of xs.entries()) log(v);
const xs = [1, 2];
for (const [i] of xs.entries()) log(i);
```

### ✅ Correct

```js
const xs = [1, 2];
for (const v of xs) log(v);
const xs = [1, 2];
for (const i of xs.keys()) log(i);
```

## Options

This rule has no options.

## When Not To Use It

Turn it off if `unicorn/prefer-array-iterable-methods` already runs on the same files.

## Known False Negatives

- Receivers the rule cannot prove are arrays (untyped parameters): `Map#entries()` has the same shape and must not change.
- `.entries()` consumed by `Array.from`, `map` or spread.
- `for (const [i, v] of arr.entries())` with `let`/`var` bindings that are reassigned in the body are counted as used.
