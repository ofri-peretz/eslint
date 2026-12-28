---
title: no-manually-wrapped-comments
description: 'Comment sentences are not wrapped by hand.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** no-manually-wrapped-comments, ESLint rule, oxlint

<!-- @rule-summary -->

Comment sentences are not wrapped by hand.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                |
| ------------ | -------------------------------------- |
| **Severity** | Low                                    |
| **Auto-Fix** | None                                   |
| **Category** | Conventions                            |
| **Same as**  | `unicorn/no-manually-wrapped-comments` |

## Examples

### ❌ Incorrect

```ts
// This function returns the user that was
// created by the last call.
```

### ✅ Correct

```ts
// This function returns the user that was created by the last call.
```

## Options

This rule has no options.

## Known False Negatives

- Only consecutive line comments are checked.
- Only lines that read as one sentence of prose are reported.

## When Not To Use It

Turn it off if your team wraps comments at a column.
