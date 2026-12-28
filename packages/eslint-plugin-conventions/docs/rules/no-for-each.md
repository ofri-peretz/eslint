---
title: no-for-each
description: 'Iteration uses for...of instead of forEach().'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** no-for-each, ESLint rule, oxlint

<!-- @rule-summary -->

Iteration uses for...of instead of forEach().
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details               |
| ------------ | --------------------- |
| **Severity** | Low                   |
| **Auto-Fix** | None                  |
| **Category** | Conventions           |
| **Same as**  | `unicorn/no-for-each` |

## Examples

### ❌ Incorrect

```ts
items.forEach((item) => use(item));
```

### ✅ Correct

```ts
for (const item of items) use(item);
```

## Options

`ignore` (string array, default `['Children', 'React.Children', 'R', 'pIteration']`) lists receivers to accept.

## Known False Negatives

- Every other receiver with a `forEach` method is reported, including `Map` and `Set`.

## When Not To Use It

Turn it off if your team prefers `forEach`.
