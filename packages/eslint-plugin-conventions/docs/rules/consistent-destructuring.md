---
title: consistent-destructuring
description: 'A destructured property is read through its binding.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** consistent-destructuring, ESLint rule, oxlint

<!-- @rule-summary -->

A destructured property is read through its binding.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                            |
| ------------ | ---------------------------------- |
| **Severity** | Low                                |
| **Auto-Fix** | None                               |
| **Category** | Conventions                        |
| **Same as**  | `unicorn/consistent-destructuring` |

## Examples

### ❌ Incorrect

```ts
const { name } = user;
log(user.name);
```

### ✅ Correct

```ts
const { name } = user;
log(name);
```

## Options

This rule has no options.

## Known False Negatives

- A read after a call, `new`, `await` or `yield` is not reported, because the object may have changed.
- Reads inside a nested function are not reported.

## When Not To Use It

Turn it off if your team prefers to read properties through the object.
