---
title: no-xor-as-power
description: Disallow `^` between two decimal integer literals, where `**` was meant.
tags: ['reliability', 'operators', 'logic']
category: quality
autofix: false
---

> **Keywords:** no-xor-as-power, xor, exponent, caret, power operator, ESLint rule, oxlint

<!-- @rule-summary -->

In JavaScript `^` is bitwise XOR, so `2 ^ 8` is `10`, not `256`. Writers coming from maths, spreadsheets or other languages reach for `^` when they mean `**`. The rule reports `^` between two plain decimal integers and suggests `**`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | High                                                                                                                                         |
| **Auto-Fix** | Suggestion                                                                                                                                   |
| **Category** | Reliability                                                                                                                                  |
| **Same as**  | [`unicorn/no-xor-as-exponentiation`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-xor-as-exponentiation.md) |

## Examples

### ❌ Incorrect

```js
const bytes = 2 ^ 10;
const big = 10 ^ 6;
```

### ✅ Correct

```js
const bytes = 2 ** 10;
const mask = 0xff ^ 0x0f;
const flipped = flags ^ 1;
```

## What is not reported

- Hex, binary or octal literals (`0xff ^ 1`): they read as deliberate bit work.
- Any operand that is not a number literal, such as `flags ^ 1`.
- Fractions such as `2.5 ^ 2`.

## Options

This rule has no options.

## Known False Negatives

- `base ^ 2` with a variable base is left alone, because XOR on a variable is common bit work.
- Constants that hold numbers (`const TWO = 2; TWO ^ 8`) are not followed.

## When Not To Use It

Turn it off if `unicorn/no-xor-as-exponentiation` already runs on the same files.
