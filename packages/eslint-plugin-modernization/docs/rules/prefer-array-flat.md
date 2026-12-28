---
title: prefer-array-flat
description: 'Prefer `.flat()` over flattening one level by hand.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-array-flat, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `.flat()` over flattening one level by hand.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                                                                   |
| **Auto-Fix** | ✅ Fixable for `flatMap` and `reduce` when the call has no comments; the `[].concat(...xs)` form is report only (the spread also accepts non-array iterables) |
| **Category** | Modernization                                                                                                                                                 |
| **Same as**  | [`unicorn/prefer-array-flat`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-flat.md)                                |

## Rule Details

Prefer `.flat()` over `.flatMap(x => x)`, `.reduce((a, b) => a.concat(b), [])` and `[].concat(...xs)`. It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```js
const a = xs.flatMap((x) => x);
const b = xs.reduce((a, b) => a.concat(b), []);
const c = [].concat(...xs);
const d = xs.flatMap((x, i) => x, thisArg); // extra parameters and thisArg
```

### ✅ Correct

```js
const a = xs.flat();
```

## Options

This rule has no options.

## When Not To Use It

Turn it off if `unicorn/prefer-array-flat` already runs on the same files, or when your runtime lacks `Array.prototype.flat` (before Node 11).

## Known False Negatives

- A callback that is not an inline identity (`xs.flatMap(identity)`).
- `reduce` with a non-empty initial value or a reducer written another way.
- `_.flatten(xs)` and other library flatteners.
- `Array.prototype.concat.apply([], xs)`.
