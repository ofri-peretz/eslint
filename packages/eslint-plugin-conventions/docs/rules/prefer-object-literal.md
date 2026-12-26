---
title: prefer-object-literal
description: 'An object is built in one literal.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** prefer-object-literal, ESLint rule, oxlint

<!-- @rule-summary -->

An object is built in one literal.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                         |
| ------------ | ------------------------------- |
| **Severity** | Low                             |
| **Auto-Fix** | None                            |
| **Category** | Conventions                     |
| **Same as**  | `sonarjs/prefer-object-literal` |

## Examples

### ❌ Incorrect

```ts
const user = {};
user.id = id;
```

### ✅ Correct

```ts
const user = { id };
```

## Options

No options. An assignment that reads the object is exempt.

## Known False Negatives

- Only the statement right after the declaration is checked.

## When Not To Use It

Turn it off if you build objects step by step for readability.
