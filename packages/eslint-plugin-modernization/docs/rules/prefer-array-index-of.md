---
title: prefer-array-index-of
description: 'Prefer `.indexOf()` over `.findIndex()` with a strict-equality callback.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-array-index-of, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `.indexOf()` over `.findIndex()` with a strict-equality callback.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                                            |
| **Auto-Fix** | ✅ Fixable when the compared value is side-effect free (identifier, literal, `this` or member chain)                                   |
| **Category** | Modernization                                                                                                                          |
| **Same as**  | [`unicorn/prefer-array-index-of`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-index-of.md) |

## Rule Details

Prefer `.indexOf(value)` over `.findIndex(x => x === value)`, and `.lastIndexOf(value)` over `.findLastIndex(x => x === value)`. `undefined` is skipped because `findIndex` visits holes of sparse arrays and `indexOf` does not. It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```js
const i = xs.findIndex((x) => x === value);
```

### ✅ Correct

```js
const i = xs.indexOf(value);
```

## Options

This rule has no options.

## When Not To Use It

Turn it off if `unicorn/prefer-array-index-of` already runs on the same files.

## Known False Negatives

- `findIndex(x => x === undefined)` is left alone on purpose: `indexOf` skips holes in sparse arrays, `findIndex` does not.
- NaN checks: `x => Object.is(x, v)` is not strict equality.
