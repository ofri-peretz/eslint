---
title: require-to-fixed-digits
description: Require the digits argument of `Number#toFixed()`.
tags: ['reliability', 'numbers']
category: quality
autofix: true
---

> **Keywords:** require-to-fixed-digits, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`n.toFixed()` rounds to zero digits, which readers often take for a default of two. Naming the digits states the output. The rule reports `toFixed()` with no arguments, and the fix inserts `0`, which keeps the current output.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                                        |
| **Auto-Fix** | Yes                                                                                                                                                                        |
| **Category** | Reliability                                                                                                                                                                |
| **Same as**  | [`unicorn/require-number-to-fixed-digits-argument`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/require-number-to-fixed-digits-argument.md) |

## Examples

### ❌ Incorrect

```js
const whole = price.toFixed();
```

### ✅ Correct

```js
const whole = price.toFixed(0);
const cents = price.toFixed(2);
```

## What is not reported

- `new Big(x).toFixed()`: a decimal library's `toFixed` may have another default.
- An optional call `n.toFixed?.()`.

## Options

This rule has no options.

## Known False Negatives

- None known.

## When Not To Use It

Turn it off if `unicorn/require-number-to-fixed-digits-argument` already runs on the same files.
