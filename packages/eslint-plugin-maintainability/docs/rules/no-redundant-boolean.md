---
title: no-redundant-boolean
description: Disallow boolean literals in comparisons and boolean contexts.
tags: ['maintainability', 'readability']
category: quality
autofix: false
---

> **Keywords:** no-redundant-boolean, ESLint rule, oxlint

<!-- @rule-summary -->

`a == true` and `a && true` say less than `a`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                         |
| **Auto-Fix** | None                                                                                        |
| **Category** | Maintainability                                                                             |
| **Same as**  | [`sonarjs/no-redundant-boolean`](https://sonarsource.github.io/rspec/#/rspec/?search=S1125) |

## Examples

### ❌ Incorrect

```js
if (a == true) {
}
if (b && true) {
}
x = !true;
```

### ✅ Correct

```js
if (a) {
}
if (b) {
}
x = false;
```

## Options

This rule has no options.

## Known False Negatives

`===`/`!==` against a literal, and `a || false` in a value position (it coerces).

## When Not To Use It

Turn it off if `sonarjs/no-redundant-boolean` already runs on the same files.
