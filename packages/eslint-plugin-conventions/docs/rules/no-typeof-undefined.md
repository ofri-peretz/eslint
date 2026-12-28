---
title: no-typeof-undefined
description: 'undefined is compared directly, not through typeof.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** no-typeof-undefined, ESLint rule, oxlint

<!-- @rule-summary -->

undefined is compared directly, not through typeof.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                       |
| ------------ | ----------------------------- |
| **Severity** | Low                           |
| **Auto-Fix** | None                          |
| **Category** | Conventions                   |
| **Same as**  | `unicorn/no-typeof-undefined` |

## Examples

### ❌ Incorrect

```ts
function f(value) {
  return typeof value === 'undefined';
}
```

### ✅ Correct

```ts
function f(value) {
  return value === undefined;
}
```

## Options

`checkGlobalVariables` (boolean, default `false`) also reports names that are not declared in the file.

## Known False Negatives

- By default `typeof` on an undeclared global is accepted, because it cannot throw.

## When Not To Use It

Turn it off if your team uses `typeof` everywhere.
