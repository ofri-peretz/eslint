---
title: prefer-direct-boolean-return
description: Prefer returning a condition over an if that returns true in one branch and false in the other.
tags: ['maintainability', 'readability']
category: quality
autofix: false
---

> **Keywords:** prefer-direct-boolean-return, single boolean return, if return true else return false, ESLint rule, oxlint

<!-- @rule-summary -->

`if (c) return true; return false;` restates its own condition. `return c` says the same in one line, or `return !c` for the inverted pair; wrap it in `Boolean(c)` when `c` is not already a boolean.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                        |
| **Auto-Fix** | None                                                                                                                       |
| **Category** | Maintainability                                                                                                            |
| **Same as**  | [`sonarjs/prefer-single-boolean-return`](https://sonarsource.github.io/rspec/#/rspec/?search=prefer-single-boolean-return) |

## Examples

### ❌ Incorrect

```js
function isAdult(age) {
  if (age >= 18) {
    return true;
  }
  return false;
}
```

### ✅ Correct

```js
function isAdult(age) {
  return age >= 18;
}
```

## What is not reported

- Both branches return the same literal, or either returns anything but `true` or `false`.
- A branch that does more than return.
- An `else if` chain, which carries more than one condition.

## When Not To Use It

Turn it off if `sonarjs/prefer-single-boolean-return` already runs on the same files.
