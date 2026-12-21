---
title: prefer-math-trunc
description: 'Prefer `Math.trunc()` over bitwise tricks that truncate a number.'
tags: ['modernization']
category: modernization
autofix: false
---

> **Keywords:** prefer-math-trunc, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `Math.trunc()` over bitwise tricks that truncate a number.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Warning (modern JavaScript)                                                                                                    |
| **Auto-Fix** | Suggestions                                                                                                                    |
| **Category** | Modernization                                                                                                                  |
| **Same as**  | [`unicorn/prefer-math-trunc`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-math-trunc.md) |

## Examples

### ❌ Incorrect

```js
const whole = value | 0;
const other = ~~ratio;
```

### ✅ Correct

```js
const whole = Math.trunc(value);
const other = Math.trunc(ratio);
```

## Options

This rule has no options.

## Known False Negatives

- `x >>> 0` and `x & -1`, which are unsigned or mask idioms rather than truncation.
- The rewrite is a suggestion, not an autofix: `Math.trunc` keeps values beyond the 32-bit range that `x | 0` wraps.

## When Not To Use It

Turn it off if `unicorn/prefer-math-trunc` already runs on the same files.
