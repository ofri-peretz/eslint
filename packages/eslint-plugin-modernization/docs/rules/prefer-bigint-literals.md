---
title: prefer-bigint-literals
description: 'Prefer a `123n` literal over `BigInt(123)` when the value is a constant integer.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-bigint-literals, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer a `123n` literal over `BigInt(123)` when the value is a constant integer.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                                              |
| **Auto-Fix** | Yes                                                                                                                                      |
| **Category** | Modernization                                                                                                                            |
| **Same as**  | [`unicorn/prefer-bigint-literals`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-bigint-literals.md) |

## Examples

### ❌ Incorrect

```js
const limit = BigInt(1000);
```

### ✅ Correct

```js
const limit = 1000n;
```

## Options

This rule has no options.

## Known False Negatives

- Values computed at runtime (`BigInt(a + 1)`).
- Negative constants (`BigInt(-1)`), which would need a unary minus rewrite.

## When Not To Use It

Turn it off if `unicorn/prefer-bigint-literals` already runs on the same files.
