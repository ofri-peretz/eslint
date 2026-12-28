---
title: use-type-alias
description: 'A union or intersection type written repeatedly gets a type alias.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** use-type-alias, ESLint rule, oxlint

<!-- @rule-summary -->

A union or intersection type written repeatedly gets a type alias.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                  |
| ------------ | ------------------------ |
| **Severity** | Low                      |
| **Auto-Fix** | None                     |
| **Category** | Conventions              |
| **Same as**  | `sonarjs/use-type-alias` |

## Examples

### ❌ Incorrect

```ts
let a: A | B | C;
let b: A | B | C;
let c: A | B | C;
```

### ✅ Correct

```ts
type Letter = A | B | C;
let a: Letter;
let b: Letter;
let c: Letter;
```

## Options

`minMembers` (integer, default `3`) is the smallest union or intersection counted. `minOccurrences` (integer, default `3`) is how many times it must be written.

## Known False Negatives

- Types that differ only by naming the same type differently are not matched.
- Only the first occurrence is reported.

## When Not To Use It

Turn it off if your team writes unions inline on purpose.
