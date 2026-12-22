---
title: no-always-zero-arithmetic
description: Disallow `x * 0`, `x & 0` and `0 / x`, which are always zero whatever `x` is.
tags: ['reliability', 'operators', 'logic']
category: quality
autofix: false
---

> **Keywords:** no-always-zero-arithmetic, multiply by zero, constant zero expression, dead arithmetic, ESLint rule, oxlint

<!-- @rule-summary -->

`x * 0`, `x & 0` and `0 / x` give zero no matter what `x` is, so the other operand is dead code. It is usually a value left from debugging or a typo for another digit. The rule reports `*` and `&` with a literal `0` on either side and `/` with a literal `0` on the left.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                                                             |
| **Auto-Fix** | None                                                                                                                                               |
| **Category** | Reliability                                                                                                                                        |
| **Same as**  | [`unicorn/no-constant-zero-expression`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-constant-zero-expression.md) |

## Examples

### ❌ Incorrect

```js
const tax = price * 0;
const masked = flags & 0;
const ratio = 0 / total;
```

### ✅ Correct

```js
const tax = price * 0.17;
const masked = flags & 0x0f;
const tax = 0;
```

## What is not reported

- `x / 0`, which is `Infinity`, a different bug.
- `x + 0`, `x | 0` and `x - 0`, which are common number coercions.
- A string `'0'` operand.
- `x * 0 === 0` (and `!==`, `==`, `!=`, either side), the finite-number test: `NaN * 0` and `Infinity * 0` are `NaN`, so the product equals `0` only for a finite `x`.
- `0 * k` when the same block also has `n * k`, with `k` the same name or number and `n` a non-zero number: the first row of a written-out series, as in `buf[pos + 0 * 3]` beside `buf[pos + 1 * 3]`, or `0 * T1` beside `64 * T1` in a timer table.

## Options

This rule has no options.

## Known False Negatives

- A zero held in a constant (`const RATE = 0; price * RATE`) is not followed.
- An accidental `0 * k` in a block that also multiplies `n * k`.
- `x % 1` on integers and other always-zero forms are out of scope.

## When Not To Use It

Turn it off if `unicorn/no-constant-zero-expression` already runs on the same files.
