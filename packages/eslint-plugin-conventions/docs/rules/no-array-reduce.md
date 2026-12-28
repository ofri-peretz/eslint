---
title: no-array-reduce
description: 'reduce() is replaced by a loop.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** no-array-reduce, ESLint rule, oxlint

<!-- @rule-summary -->

reduce() is replaced by a loop.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                   |
| ------------ | ------------------------- |
| **Severity** | Low                       |
| **Auto-Fix** | None                      |
| **Category** | Conventions               |
| **Same as**  | `unicorn/no-array-reduce` |

## Examples

### ❌ Incorrect

```ts
items.reduce((acc, item) => {
  acc[item.id] = item;
  return acc;
}, {});
```

### ✅ Correct

```ts
const byId = {};
for (const item of items) byId[item.id] = item;
```

## Options

`allowSimpleOperations` (boolean, default `true`) accepts a one-expression reducer such as a sum.

## Known False Negatives

- A receiver that is not an array but has a `reduce` method is also reported.

## When Not To Use It

Turn it off if your team reads `reduce` fluently.
