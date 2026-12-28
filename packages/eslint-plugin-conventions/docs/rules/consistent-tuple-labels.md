---
title: consistent-tuple-labels
description: 'Tuple elements are all labelled or all unlabelled.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** consistent-tuple-labels, ESLint rule, oxlint

<!-- @rule-summary -->

Tuple elements are all labelled or all unlabelled.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                           |
| ------------ | --------------------------------- |
| **Severity** | Low                               |
| **Auto-Fix** | None                              |
| **Category** | Conventions                       |
| **Same as**  | `unicorn/consistent-tuple-labels` |

## Examples

### ❌ Incorrect

```ts
type Point = [x: number, number];
```

### ✅ Correct

```ts
type Point = [x: number, y: number];
```

## Options

This rule has no options.

## Known False Negatives

- A tuple with no labels at all is accepted.

## When Not To Use It

Turn it off if you label only some tuple elements on purpose.
