---
title: no-unnecessary-boolean-comparison
description: Disallow strict comparison of a boolean expression against a boolean literal.
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-unnecessary-boolean-comparison, ESLint rule, oxlint

<!-- @rule-summary -->

`done === true` and `!ok === false` compare a value that is already boolean against a boolean literal. Only syntactically boolean operands are reported (negations and comparisons), so no type information is needed.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                            |
| **Auto-Fix** | None                                                                                                                                                           |
| **Category** | Maintainability                                                                                                                                                |
| **Same as**  | [`unicorn/no-unnecessary-boolean-comparison`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-boolean-comparison.md) |

## Examples

### ❌ Incorrect

```js
if (!done === true) {
}
if (a < b === false) {
}
```

### ✅ Correct

```js
if (!done) {
}
if (a >= b) {
}
```

## Options

This rule has no options.

## What is not reported

- Loose equality (`==`, `!=`) with a boolean literal.
- Operands whose boolean-ness needs types, such as an identifier or a call.
- Comparisons of two boolean literals.

## Known False Negatives

- `flag === true` with `flag` a boolean variable is not reported: the rule does not know its type.

## When Not To Use It

Turn it off if the code base compares against booleans on purpose, for example to narrow an `unknown` value.
