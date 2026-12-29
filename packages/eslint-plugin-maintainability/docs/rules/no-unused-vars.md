---
title: no-unused-vars
description: Disallow local variables and functions that are never read
tags: ['maintainability', 'unused']
category: quality
autofix: false
---

> **Keywords:** no-unused-vars, ESLint rule, oxlint

<!-- @rule-summary -->

A local variable or function that is declared and never read.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                    |
| **Auto-Fix** | None                                                                                                   |
| **Category** | Maintainability                                                                                        |
| **Same as**  | [`sonarjs/no-unused-vars`](https://github.com/SonarSource/SonarJS/tree/master/packages/jsts/src/rules) |

## Examples

### ❌ Incorrect

```js
function f() {
  const a = 1;
}
```

### ✅ Correct

```js
function f() {
  const a = 1;
  return a;
}
```

## Options

This rule has no options.

## What is not reported

- Module and global declarations, parameters, imports and classes, which other rules own.

## Known False Negatives

- Unused module-level and global declarations.

## When Not To Use It

Turn it off where the team accepts this pattern on purpose.
