---
title: no-keyword-prefix
description: 'Names are not prefixed with a keyword.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** no-keyword-prefix, ESLint rule, oxlint

<!-- @rule-summary -->

Names are not prefixed with a keyword.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                     |
| ------------ | --------------------------- |
| **Severity** | Low                         |
| **Auto-Fix** | None                        |
| **Category** | Conventions                 |
| **Same as**  | `unicorn/no-keyword-prefix` |

## Examples

### ❌ Incorrect

```ts
const newUser = create();
```

### ✅ Correct

```ts
const createdUser = create();
```

## Options

`disallowedPrefixes` (string array, default `['new', 'class']`) lists the prefixes.

## Known False Negatives

- Property names are not checked.
- `className` is accepted.

## When Not To Use It

Turn it off if such names are clear to your team.
