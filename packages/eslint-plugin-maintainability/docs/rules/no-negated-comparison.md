---
title: no-negated-comparison
description: Disallow negating an equality comparison.
tags: ['maintainability', 'readability']
category: quality
autofix: false
---

> **Keywords:** no-negated-comparison, inverted boolean check, negated equality, !(a === b), ESLint rule, oxlint

<!-- @rule-summary -->

`!(a === b)` makes the reader flip the operator in their head; `a !== b` says it directly. Only equality operators are reported: `!(a < b)` is not `a >= b` when either side is `NaN`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                  |
| **Auto-Fix** | None                                                                                                                 |
| **Category** | Maintainability                                                                                                      |
| **Same as**  | [`sonarjs/no-inverted-boolean-check`](https://sonarsource.github.io/rspec/#/rspec/?search=no-inverted-boolean-check) |

## Examples

### ❌ Incorrect

```js
if (!(status === 'done')) retry();
```

### ✅ Correct

```js
if (status !== 'done') retry();
```

## What is not reported

- Relational comparisons (`!(a < b)`), whose inverse differs for `NaN`. This is narrower than `sonarjs/no-inverted-boolean-check`.
- A negated logical expression (`!(a && b)`).

## When Not To Use It

Turn it off if `sonarjs/no-inverted-boolean-check` already runs on the same files.
