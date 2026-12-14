---
title: no-accidental-bitwise-operator
description: Disallow a bitwise `&` / `|` / `|=` where the operands show a logical operator was meant.
tags: ['reliability', 'logic']
category: quality
autofix: false
---

> **Keywords:** no-accidental-bitwise-operator, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`obj & obj.prop` and `options | {}` are a logical operator missing one character. The bitwise form turns both sides into 32-bit integers, so the guard returns `0` and the fallback returns a number instead of an object. The rule reports a `&` whose right side reads a property of its left identifier, and a `|` or `|=` whose right side can never be a number.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                                                                   |
| **Auto-Fix** | No                                                                                                                                                       |
| **Category** | Reliability                                                                                                                                              |
| **Same as**  | [`unicorn/no-accidental-bitwise-operator`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-accidental-bitwise-operator.md) |

## Examples

### ❌ Incorrect

```js
const name = user & user.name;
const opts = options | {};
label |= 'untitled';
```

### ✅ Correct

```js
const name = user && user.name;
const opts = options || {};
const flags = READ | WRITE;
```

## What is not reported

- `a & b.mask`: the member's object is not the left operand, so this reads as a bit mask.
- `a | 4`, `a | b`: the right side may be a number.

## Options

This rule has no options.

## Known False Negatives

- A fallback reached through a `const` (`const d = {}; o | d`) is not followed.
- `a.b & a.b.c` with a member on the left is not reported.

## When Not To Use It

Turn it off if `unicorn/no-accidental-bitwise-operator` already runs on the same files.
