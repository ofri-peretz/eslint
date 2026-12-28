---
title: no-unreadable-for-of-expression
description: 'A for...of header iterates a simple expression.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** no-unreadable-for-of-expression, ESLint rule, oxlint

<!-- @rule-summary -->

A for...of header iterates a simple expression.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                   |
| ------------ | ----------------------------------------- |
| **Severity** | Low                                       |
| **Auto-Fix** | None                                      |
| **Category** | Conventions                               |
| **Same as**  | `unicorn/no-unreadable-for-of-expression` |

## Examples

### ❌ Incorrect

```ts
for (const item of a ? b : c) use(item);
```

### ✅ Correct

```ts
const source = a ? b : c;
for (const item of source) use(item);
```

## Options

This rule has no options.

## Known False Negatives

- Only the `for...of` header is checked.

## When Not To Use It

Turn it off if long loop headers are fine with your team.
