---
title: no-confusing-array-with
description: Disallow `Array#with()` at `array.length` or at a negative literal index.
tags: ['reliability', 'arrays']
category: quality
autofix: false
---

> **Keywords:** no-confusing-array-with, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`arr.with(arr.length, x)` throws a RangeError: `with` replaces an existing element and cannot append. `arr.with(-1, x)` counts from the end, which reads like an error code and hides which element changes. The rule reports both index forms.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Medium                                                                                                                                     |
| **Auto-Fix** | No                                                                                                                                         |
| **Category** | Reliability                                                                                                                                |
| **Same as**  | [`unicorn/no-confusing-array-with`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-confusing-array-with.md) |

## Examples

### ❌ Incorrect

```js
const a = list.with(list.length, item);
const b = list.with(-1, item);
```

### ✅ Correct

```js
const a = [...list, item];
const b = list.with(list.length - 1, item);
```

## What is not reported

- `arr.with(other.length, x)` on a different array, and `-0`.
- An optional call or member, or a receiver the source proves is not an array.

## Options

This rule has no options.

## Known False Negatives

- A negative index held in a variable is not reported.

## When Not To Use It

Turn it off if `unicorn/no-confusing-array-with` already runs on the same files.
