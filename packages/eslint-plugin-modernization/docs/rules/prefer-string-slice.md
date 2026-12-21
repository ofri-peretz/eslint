---
title: prefer-string-slice
description: 'Prefer `slice()` over the deprecated `substr()` and the inconsistent `substring()`.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-string-slice, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `slice()` over the deprecated `substr()` and the inconsistent `substring()`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                                        |
| **Auto-Fix** | Yes                                                                                                                                |
| **Category** | Modernization                                                                                                                      |
| **Same as**  | [`unicorn/prefer-string-slice`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-string-slice.md) |

## Examples

### ❌ Incorrect

```js
const head = title.substr(0, 10);
const tail = title.substring(3, 8);
```

### ✅ Correct

```js
const head = title.slice(0, 10);
const tail = title.slice(3, 8);
```

## Options

This rule has no options.

## Known False Negatives

- Calls through a computed name (`s["substr"](1)`).
- No fix when the two methods could disagree (negative or non-literal arguments, swapped bounds, `substr(start, length)` with a non-zero start); the report is still raised.

## When Not To Use It

Turn it off if `unicorn/prefer-string-slice` already runs on the same files.
