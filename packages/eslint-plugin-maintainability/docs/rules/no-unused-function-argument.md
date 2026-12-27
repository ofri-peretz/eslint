---
title: no-unused-function-argument
description: Disallow function parameters that are never read
tags: ['maintainability', 'unused']
category: quality
autofix: false
---

> **Keywords:** no-unused-function-argument, ESLint rule, oxlint

<!-- @rule-summary -->

A parameter the function never reads, in any position. Prefix it with `_` to mark it intentional.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                 |
| **Auto-Fix** | None                                                                                                                |
| **Category** | Maintainability                                                                                                     |
| **Same as**  | [`sonarjs/no-unused-function-argument`](https://github.com/SonarSource/SonarJS/tree/master/packages/jsts/src/rules) |

## Examples

### ❌ Incorrect

```js
function f(a, b) {
  return b;
}
```

### ✅ Correct

```js
function f(_a, b) {
  return b;
}
```

## Options

This rule has no options.

## What is not reported

- `_name` parameters, setters, `this`, TypeScript parameter properties.
- Functions that read `arguments`.

## Known False Negatives

- One `arguments` access exempts every parameter of that function.

## When Not To Use It

Turn it off where the team accepts this pattern on purpose.
