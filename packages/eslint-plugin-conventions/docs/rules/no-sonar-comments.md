---
title: no-sonar-comments
description: 'No `NOSONAR` comments.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** no-sonar-comments, ESLint rule, oxlint

<!-- @rule-summary -->

No `NOSONAR` comments.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                     |
| ------------ | --------------------------- |
| **Severity** | Low                         |
| **Auto-Fix** | None                        |
| **Category** | Conventions                 |
| **Same as**  | `sonarjs/no-sonar-comments` |

## Examples

### ❌ Incorrect

```ts
const key = read(); // NOSONAR
```

### ✅ Correct

```ts
const key = read();
```

## Options

No options.

## Known False Negatives

- Only comments are read, not strings.

## When Not To Use It

Turn it off if Sonar is your only analyzer and `NOSONAR` is your agreed suppression.
