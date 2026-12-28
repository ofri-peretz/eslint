---
title: explicit-length-check
description: 'A length or size check says what it compares against.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** explicit-length-check, ESLint rule, oxlint

<!-- @rule-summary -->

A length or size check says what it compares against.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                         |
| ------------ | ------------------------------- |
| **Severity** | Low                             |
| **Auto-Fix** | None                            |
| **Category** | Conventions                     |
| **Same as**  | `unicorn/explicit-length-check` |

## Examples

### ❌ Incorrect

```ts
if (list.length) run();
```

### ✅ Correct

```ts
if (list.length > 0) run();
```

## Options

This rule has no options.

## Known False Negatives

- Only `length` and `size` in a boolean position are reported.
- A computed read such as `list["length"]` is not reported.

## When Not To Use It

Turn it off if your team reads a zero length as false on purpose.
