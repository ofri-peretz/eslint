---
title: no-undefined-assignment
description: '`undefined` is not assigned as a value.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** no-undefined-assignment, ESLint rule, oxlint

<!-- @rule-summary -->

`undefined` is not assigned as a value.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                           |
| ------------ | --------------------------------- |
| **Severity** | Low                               |
| **Auto-Fix** | None                              |
| **Category** | Conventions                       |
| **Same as**  | `sonarjs/no-undefined-assignment` |

## Examples

### ❌ Incorrect

```ts
let user = undefined;
cache.entry = undefined;
```

### ✅ Correct

```ts
let user;
delete cache.entry;
```

## Options

No options.

## Known False Negatives

- `return undefined` and passing `undefined` as an argument are not assignments.

## When Not To Use It

Turn it off if you reset variables with `undefined` on purpose.
