---
title: empty-brace-spaces
description: 'Empty braces hold no whitespace.'
tags: ['conventions']
category: quality
autofix: true
---

> **Keywords:** empty-brace-spaces, ESLint rule, oxlint

<!-- @rule-summary -->

Empty braces hold no whitespace.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                      |
| ------------ | ---------------------------- |
| **Severity** | Low                          |
| **Auto-Fix** | Yes                          |
| **Category** | Conventions                  |
| **Same as**  | `unicorn/empty-brace-spaces` |

## Examples

### ❌ Incorrect

```ts
class A {}
```

### ✅ Correct

```ts
class A {}
```

## Options

This rule has no options.

## Known False Negatives

- Braces that hold a comment are left alone.

## When Not To Use It

Turn it off if a formatter already owns this.
