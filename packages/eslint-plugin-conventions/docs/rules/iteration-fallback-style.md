---
title: iteration-fallback-style
description: 'An optional loop source is handled one way.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** iteration-fallback-style, ESLint rule, oxlint

<!-- @rule-summary -->

An optional loop source is handled one way.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                            |
| ------------ | ---------------------------------- |
| **Severity** | Low                                |
| **Auto-Fix** | None                               |
| **Category** | Conventions                        |
| **Same as**  | `unicorn/iteration-fallback-style` |

## Examples

### ❌ Incorrect

```ts
for (const item of items || []) use(item);
```

### ✅ Correct

```ts
if (items) {
  for (const item of items) use(item);
}
```

## Options

A string option: `'guard'` (default) asks for an `if`, `'fallback'` asks for `|| []`.

## Known False Negatives

- Only `for...of` and `for...in` sources are checked.

## When Not To Use It

Turn it off if both forms are fine with your team.
