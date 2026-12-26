---
title: no-nested-incdec
description: '`++` and `--` are statements of their own.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** no-nested-incdec, ESLint rule, oxlint

<!-- @rule-summary -->

`++` and `--` are statements of their own.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                    |
| ------------ | -------------------------- |
| **Severity** | Low                        |
| **Auto-Fix** | None                       |
| **Category** | Conventions                |
| **Same as**  | `sonarjs/no-nested-incdec` |

## Examples

### ❌ Incorrect

```ts
const next = list[i++];
```

### ✅ Correct

```ts
const next = list[i];
i++;
```

## Options

No options. A `for` update such as `i++, j--` is allowed.

## Known False Negatives

- Compound assignments such as `x += 1` inside an expression are not checked.

## When Not To Use It

Turn it off if your team reads `list[i++]` as idiomatic.
