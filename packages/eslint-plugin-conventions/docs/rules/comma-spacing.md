---
title: comma-spacing
description: 'A comma has no space before it and one space after it.'
tags: ['conventions']
category: quality
autofix: true
---

> **Keywords:** comma-spacing, ESLint rule, oxlint

<!-- @rule-summary -->

A comma has no space before it and one space after it.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                 |
| ------------ | ----------------------- |
| **Severity** | Low                     |
| **Auto-Fix** | Yes                     |
| **Category** | Conventions             |
| **Same as**  | `unicorn/comma-spacing` |

## Examples

### ❌ Incorrect

```ts
call(a, b);
```

### ✅ Correct

```ts
call(a, b);
```

## Options

`allowAlignment` (boolean, default `false`) allows more than one space after a comma, for aligned tables.

## Known False Negatives

- A comma that ends or starts a line is not checked on that side.

## When Not To Use It

Turn it off if Prettier or another formatter owns your whitespace.
