---
title: no-nested-assignment
description: Disallow an assignment inside another expression.
tags: ['maintainability', 'readability']
category: quality
autofix: false
---

> **Keywords:** no-nested-assignment, ESLint rule, oxlint

<!-- @rule-summary -->

`if ((a = b))` reads like a typo for `==`. Assign on its own line.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                         |
| **Auto-Fix** | None                                                                                        |
| **Category** | Maintainability                                                                             |
| **Same as**  | [`sonarjs/no-nested-assignment`](https://sonarsource.github.io/rspec/#/rspec/?search=S1121) |

## Examples

### ❌ Incorrect

```js
if ((a = next())) {
}
f((b = 1));
```

### ✅ Correct

```js
a = next();
if (a) {
}
```

## Options

This rule has no options.

## Known False Negatives

Chained assignment, declarator initialisers, sequences, arrow bodies, `for` heads, `while ((m = re.exec(s)) !== null)` and `cond && (a = 1)` statements.

## When Not To Use It

Turn it off if `sonarjs/no-nested-assignment` already runs on the same files.
