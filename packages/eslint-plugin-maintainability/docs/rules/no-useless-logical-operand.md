---
title: no-useless-logical-operand
description: Disallow a logical operand that cannot change the result, such as true && x or x || false.
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-useless-logical-operand, ESLint rule, oxlint

<!-- @rule-summary -->

`true && x` is `x`, `false || x` is `x`, and `false && x` or `true || x` never evaluates `x`. A literal on the right is reported only when the value is known to be boolean or only read for truthiness.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                                                              |
| **Auto-Fix** | None                                                                                                                                             |
| **Category** | Maintainability                                                                                                                                  |
| **Same as**  | [`unicorn/no-useless-logical-operand`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-logical-operand.md) |

## Examples

### ❌ Incorrect

```js
const a = true && x;
const b = false || x;
if (ok === 1 && true) {
}
const c = false && expensive();
```

### ✅ Correct

```js
const a = x;
const b = x;
if (ok === 1) {
}
```

## Options

This rule has no options.

## What is not reported

- `x && true` and `x || false` where `x` may be a non-boolean and the value is used: the operator converts or selects it.
- Non-literal operands, `??`, and literals other than booleans.
- A literal on the right when the left operand is unknown and the expression is not read for truthiness.

## Known False Negatives

- `x && true` in a returned or assigned position with an unknown `x` is not reported.
- `false && x` is reported as dead code even when the author disabled the expression on purpose.

## When Not To Use It

Turn it off if you keep `false && x` or `true || x` as a switch to disable code temporarily.
