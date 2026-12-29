---
title: max-lines
description: Enforce a maximum number of lines of code per file
tags: ['maintainability', 'size']
category: quality
autofix: false
---

> **Keywords:** max-lines, ESLint rule, oxlint

<!-- @rule-summary -->

A file with more than `maximum` lines of code (default 1000). Blank and comment-only lines do not count.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                               |
| **Auto-Fix** | None                                                                                              |
| **Category** | Maintainability                                                                                   |
| **Same as**  | [`sonarjs/max-lines`](https://github.com/SonarSource/SonarJS/tree/master/packages/jsts/src/rules) |

## Examples

### ❌ Incorrect

```js
// with { maximum: 2 }
const a = 1;
const b = 2;
const c = 3;
```

### ✅ Correct

```js
// with { maximum: 2 }
const a = 1;

// comments and blank lines are free
const b = 2;
```

## Options

| Option    | Type      | Default | Description                       |
| --------- | --------- | ------- | --------------------------------- |
| `maximum` | `integer` | `1000`  | Lines of code allowed in one file |

## What is not reported

- Blank lines and comment-only lines.

## Known False Negatives

- The count is lines, not statements: one very long line counts once.

## When Not To Use It

Turn it off where the team accepts this pattern on purpose.
