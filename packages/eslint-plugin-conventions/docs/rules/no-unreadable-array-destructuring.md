---
title: no-unreadable-array-destructuring
description: 'Array destructuring stays readable.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** no-unreadable-array-destructuring, ESLint rule, oxlint

<!-- @rule-summary -->

Array destructuring stays readable.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                     |
| ------------ | ------------------------------------------- |
| **Severity** | Low                                         |
| **Auto-Fix** | None                                        |
| **Category** | Conventions                                 |
| **Same as**  | `unicorn/no-unreadable-array-destructuring` |

## Examples

### ❌ Incorrect

```ts
const [, , third] = list;
```

### ✅ Correct

```ts
const third = list[2];
```

## Options

`maximumIgnoredElements` (integer, default `1`) is the longest run of skipped elements accepted.

## Known False Negatives

- A parenthesised default in a pattern is not checked.

## When Not To Use It

Turn it off if your team reads such patterns easily.
