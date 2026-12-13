---
title: no-same-value-returns
description: Disallow a function whose every return gives the same constant or the same untouched local.
tags: ['maintainability', 'readability']
category: quality
autofix: false
---

> **Keywords:** no-same-value-returns, ESLint rule, oxlint

<!-- @rule-summary -->

When every `return` of a function gives the same value and the function cannot end any other way, the caller learns nothing from the result. Return nothing, or make the value say which path ran.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                         |
| **Auto-Fix** | None                                                                                        |
| **Category** | Maintainability                                                                             |
| **Same as**  | [`sonarjs/no-invariant-returns`](https://sonarsource.github.io/rspec/#/rspec/?search=S3516) |

## Examples

### ❌ Incorrect

```js
function check(a) {
  if (a < 0) {
    return false;
  }
  return false;
}
```

### ✅ Correct

```js
function check(a) {
  if (a < 0) {
    return false;
  }
  return true;
}
```

## What is not reported

- A function that can run off its end, throw, or has a bare `return`.
- Generators.
- A local changed or passed on between the returns.
- A function whose branches each do work before returning, where the value is a status.

## When Not To Use It

Turn it off if `sonarjs/no-invariant-returns` already runs on the same files.
