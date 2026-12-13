---
title: no-same-line-if
description: Disallow an if on the line where the previous multi-line if ends.
tags: ['maintainability', 'readability']
category: quality
autofix: false
---

> **Keywords:** no-same-line-if, ESLint rule, oxlint

<!-- @rule-summary -->

An `if` that opens on the closing line of the previous `if` reads like an `else if` but is a separate statement, so the reader sees a chain that is not there.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                             |
| **Auto-Fix** | None                                                                                            |
| **Category** | Maintainability                                                                                 |
| **Same as**  | [`sonarjs/no-same-line-conditional`](https://sonarsource.github.io/rspec/#/rspec/?search=S3972) |

## Examples

### ❌ Incorrect

<!-- prettier-ignore -->
```js
if (a) {
  one();
} if (b) {
  two();
}
```

### ✅ Correct

```js
if (a) {
  one();
}
if (b) {
  two();
}

// or, when they are meant to be a chain
if (a) {
  one();
} else if (b) {
  two();
}
```

## What is not reported

- Two `if` statements that are both on one line.
- An `if` after a statement that is not an `if`.
- An `else if`, which is one statement.

## When Not To Use It

Turn it off if `sonarjs/no-same-line-conditional` already runs on the same files.
