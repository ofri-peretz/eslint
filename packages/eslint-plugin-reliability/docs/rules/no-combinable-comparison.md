---
title: no-combinable-comparison
description: Disallow two comparisons of the same operands that one comparison operator expresses.
tags: ['reliability', 'logic']
category: quality
autofix: false
---

> **Keywords:** no-combinable-comparison, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`a === b || a < b` is `a <= b`, and `a <= b && a >= b` is `a === b`. Two comparisons of the same operands hide the boundary the code means, and a typo in one half is hard to see. The rule reports an `||` or `&&` of two comparisons on the same operands, in either order, that one operator expresses.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                                                  |
| **Auto-Fix** | No                                                                                                                                   |
| **Category** | Reliability                                                                                                                          |
| **Same as**  | [`unicorn/no-double-comparison`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-double-comparison.md) |

## Examples

### ❌ Incorrect

```js
if (count === limit || count < limit) {
}
const changed = a < b || a > b;
const same = x <= y && y <= x;
```

### ✅ Correct

```js
if (count <= limit) {
}
const changed = a !== b;
const same = x === y;
```

## What is not reported

- Operands that are calls or optional chains, which may differ between evaluations.
- A regular expression operand, where `<=` and `===` compare different things.

## Options

This rule has no options.

## Known False Negatives

- Comparisons separated by other terms, as in `a === b || c || a < b`, are not reported.

## When Not To Use It

Turn it off if `unicorn/no-double-comparison` already runs on the same files.
