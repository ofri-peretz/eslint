---
title: public-static-readonly
description: 'A public static class field is `readonly`.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** public-static-readonly, ESLint rule, oxlint

<!-- @rule-summary -->

A public static class field is `readonly`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                          |
| ------------ | -------------------------------- |
| **Severity** | Low                              |
| **Auto-Fix** | None                             |
| **Category** | Conventions                      |
| **Same as**  | `sonarjs/public-static-readonly` |

## Examples

### ❌ Incorrect

```ts
class Config {
  static url = 'x';
}
```

### ✅ Correct

```ts
class Config {
  static readonly url = 'x';
}
```

## Options

No options. `private`, `protected`, `#private` and `declare` fields are exempt.

## Known False Negatives

- Static accessors and methods are not checked.

## When Not To Use It

Turn it off for classes that hold deliberately mutable shared state.
