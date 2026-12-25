---
title: prefer-array-slice
description: 'Prefer `.slice()` over `.splice()` when only reading from the returned array.'
tags: ['modernization']
category: modernization
autofix: false
---

> **Keywords:** prefer-array-slice, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `.slice()` over `.splice()` when only reading from the returned array.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                                      |
| **Auto-Fix** | Report only                                                                                                                      |
| **Category** | Modernization                                                                                                                    |
| **Same as**  | [`unicorn/prefer-array-slice`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-slice.md) |

## Rule Details

Prefer `arr.slice(n)` over `arr.splice(n)` when the result is read through an index or `.at()`. `splice` also deletes the tail of `arr`, so this rule reports and never fixes: keep `splice` if the removal is intended. It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```js
const first = xs.splice(1)[0];
const last = xs.splice(-3).at(-1);
```

### ✅ Correct

```js
const first = xs.slice(1)[0];
const last = xs.slice(-3).at(-1);
```

## Options

This rule has no options.

## When Not To Use It

Keep `splice` (and turn this rule off for the line) when removing the tail is the intent. The rule cannot tell, which is why it never fixes.

## Known False Negatives

- `splice` calls with two or more arguments.
- Results that are stored first and read later: `const r = xs.splice(1); r[0]`.
- Receivers that are not arrays are skipped when types prove it.
