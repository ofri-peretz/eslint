---
title: no-redundant-comparison
description: Disallow a strict equality in an && chain that the other operands already imply.
tags: ['maintainability', 'redundancy']
category: quality
autofix: false
---

> **Keywords:** no-redundant-comparison, redundant comparison, equality chain, && operands, ESLint rule, oxlint

<!-- @rule-summary -->

In `a === b && a === 1 && b === 1`, the last comparison adds nothing: `a === b` and `a === 1` already force `b === 1`. The rule reports a `===` comparison in an `&&` chain when an earlier comparison in the same chain has the same literal and its name is equal to the name in the later one, directly or through other equality links.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                                                        |
| **Auto-Fix** | None                                                                                                                                       |
| **Category** | Maintainability                                                                                                                            |
| **Same as**  | [`unicorn/no-redundant-comparison`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-redundant-comparison.md) |

## Examples

### ❌ Incorrect

```js
if (a === b && a === 1 && b === 1) {
}
```

### ✅ Correct

```js
if (a === b && a === 1) {
}
```

## Options

This rule has no options.

## What is not reported

- Chains with an operator other than `===` and `&&`, or with a call, member or other operand that is not an `identifier === literal` or `identifier === identifier` comparison: the rule skips the whole chain.
- Comparisons of a name with a non-literal value.
- Operands of an `||` expression: each `&&` group inside it is checked on its own.

## Known False Negatives

- Numeric bounds are not compared: `a > 1 && a > 0` is not reported.
- Disequalities (`!==`) are not used, so `a === 1 && a !== 2` is not reported.
- Literals are compared by their source text, so `1` and `1.0` are treated as different.

## When Not To Use It

Turn it off if `unicorn/no-redundant-comparison` already runs on the same files.
