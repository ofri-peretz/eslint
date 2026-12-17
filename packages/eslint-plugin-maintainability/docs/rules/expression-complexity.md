---
title: expression-complexity
description: Limit the conditional operators chained in one expression.
tags: ['maintainability', 'readability']
category: quality
autofix: false
---

> **Keywords:** expression-complexity, ESLint rule, oxlint

<!-- @rule-summary -->

Long `&&`, `||` and `?:` chains hide what the condition means. Count resets inside calls, objects, JSX and functions.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                          |
| **Auto-Fix** | None                                                                                         |
| **Category** | Maintainability                                                                              |
| **Same as**  | [`sonarjs/expression-complexity`](https://sonarsource.github.io/rspec/#/rspec/?search=S1067) |

## Examples

### ❌ Incorrect

```js
x = a && b && c && d && e;
```

### ✅ Correct

```js
const ready = a && b;
x = ready && c && d;
```

## Options

`max` (integer, default `3`): the most `&&`, `||`, `??` and ternary operators allowed in one expression.

## Known False Negatives

Option `max` (default 3). `??` is not counted.

## When Not To Use It

Turn it off if `sonarjs/expression-complexity` already runs on the same files.
