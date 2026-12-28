---
title: consistent-conditional-object-spread
description: 'Conditional object spreads use one style.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** consistent-conditional-object-spread, ESLint rule, oxlint

<!-- @rule-summary -->

Conditional object spreads use one style.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                        |
| ------------ | ---------------------------------------------- |
| **Severity** | Low                                            |
| **Auto-Fix** | None                                           |
| **Category** | Conventions                                    |
| **Same as**  | `unicorn/consistent-conditional-object-spread` |

## Examples

### ❌ Incorrect

```ts
const options = { ...(flag ? { a: 1 } : {}) };
```

### ✅ Correct

```ts
const options = { ...(flag && { a: 1 }) };
```

## Options

A string option: `'logical'` (default) asks for `&&`, `'ternary'` asks for a conditional with an empty object.

## Known False Negatives

- A conditional whose test is the spread value itself is left alone.
- Only spreads inside object literals are checked.

## When Not To Use It

Turn it off if your team mixes both styles on purpose.
