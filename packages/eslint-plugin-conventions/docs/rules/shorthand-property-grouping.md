---
title: shorthand-property-grouping
description: 'Shorthand properties are grouped at the start or the end of an object literal.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** shorthand-property-grouping, ESLint rule, oxlint

<!-- @rule-summary -->

Shorthand properties are grouped at the start or the end of an object literal.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                               |
| ------------ | ------------------------------------- |
| **Severity** | Low                                   |
| **Auto-Fix** | None                                  |
| **Category** | Conventions                           |
| **Same as**  | `sonarjs/shorthand-property-grouping` |

## Examples

### ❌ Incorrect

```ts
const o = { a: 1, b, c: 2 };
```

### ✅ Correct

```ts
const o = { b, a: 1, c: 2 };
```

## Options

`location` is `either` (default), `start` or `end`.

## Known False Negatives

- Each run between spreads is grouped on its own, because a spread cannot be moved past.

## When Not To Use It

Turn it off if you order properties by meaning.
