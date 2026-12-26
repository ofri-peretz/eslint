---
title: max-union-size
description: 'A large union type is declared once, as a type alias.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** max-union-size, ESLint rule, oxlint

<!-- @rule-summary -->

A large union type is declared once, as a type alias.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                  |
| ------------ | ------------------------ |
| **Severity** | Low                      |
| **Auto-Fix** | None                     |
| **Category** | Conventions              |
| **Same as**  | `sonarjs/max-union-size` |

## Examples

### ❌ Incorrect

```ts
function f(v: 'a' | 'b' | 'c' | 'd') {}
```

### ✅ Correct

```ts
type Letter = 'a' | 'b' | 'c' | 'd';
function f(v: Letter) {}
```

## Options

`max` (integer, default `3`) is the largest union allowed outside a type alias.

## Known False Negatives

- The key list of `Pick` and `Omit` is exempt, since it names members that already exist.

## When Not To Use It

Turn it off if your team writes wide inline unions on purpose.
