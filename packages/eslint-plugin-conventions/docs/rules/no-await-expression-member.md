---
title: no-await-expression-member
description: 'An awaited value is named before it is read.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** no-await-expression-member, ESLint rule, oxlint

<!-- @rule-summary -->

An awaited value is named before it is read.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                              |
| ------------ | ------------------------------------ |
| **Severity** | Low                                  |
| **Auto-Fix** | None                                 |
| **Category** | Conventions                          |
| **Same as**  | `unicorn/no-await-expression-member` |

## Examples

### ❌ Incorrect

```ts
const data = (await load()).data;
```

### ✅ Correct

```ts
const response = await load();
const data = response.data;
```

## Options

This rule has no options.

## Known False Negatives

- A member read on a call of the awaited value, such as `(await x)()`, is not reported.

## When Not To Use It

Turn it off if you prefer the one-line form.
