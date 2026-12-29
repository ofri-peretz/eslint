---
title: max-lines-per-function
description: Enforce a maximum number of lines of code per function
tags: ['maintainability', 'size']
category: quality
autofix: false
---

> **Keywords:** max-lines-per-function, ESLint rule, oxlint

<!-- @rule-summary -->

A function with more than `maximum` lines of code (default 200). Blank and comment-only lines do not count.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                            |
| **Auto-Fix** | None                                                                                                           |
| **Category** | Maintainability                                                                                                |
| **Same as**  | [`sonarjs/max-lines-per-function`](https://github.com/SonarSource/SonarJS/tree/master/packages/jsts/src/rules) |

## Examples

### ❌ Incorrect

```js
// with { maximum: 3 }
function f() {
  one();
  two();
}
```

### ✅ Correct

```js
// with { maximum: 3 }
function f() {
  one();
}
```

## Options

| Option    | Type      | Default | Description                         |
| --------- | --------- | ------- | ----------------------------------- |
| `maximum` | `integer` | `200`   | Lines of code allowed in a function |

## What is not reported

- IIFEs (module wrappers).
- React components.

## Known False Negatives

- A long function split over one-line statements separated by `;` counts once per line.

## When Not To Use It

Turn it off where the team accepts this pattern on purpose.
