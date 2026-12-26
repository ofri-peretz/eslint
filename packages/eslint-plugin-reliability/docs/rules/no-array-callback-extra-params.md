---
title: no-array-callback-extra-params
description: Disallow passing a function whose optional second parameter would receive the array index.
tags: ['reliability', 'arrays']
category: quality
autofix: false
---

> **Keywords:** no-array-callback-extra-params, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`['1', '2', '3'].map(parseInt)` returns `[1, NaN, NaN]`: the callback receives the index as `parseInt`'s radix. The rule reports `parseInt`, and any function whose optional second parameter is not a number, when it is passed straight to an array iteration method.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | High                                                                                                                                               |
| **Auto-Fix** | No                                                                                                                                                 |
| **Category** | Reliability                                                                                                                                        |
| **Same as**  | [`unicorn/no-array-callback-reference`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-array-callback-reference.md) |

## Examples

### ❌ Incorrect

```ts
['1', '2', '3'].map(parseInt);

function label(x, prefix = '') {
  return prefix + x;
}
items.map(label);
```

### ✅ Correct

```ts
['1', '2', '3'].map((s) => parseInt(s, 10));

items.map((x) => label(x));
```

## What is not reported

- A callback whose second parameter is required, or is a number.
- A receiver the source does not prove to be an array.

## Options

This rule has no options.

## Known False Negatives

- Without type information, a callback imported from another file is not read.

## When Not To Use It

Turn it off if `unicorn/no-array-callback-reference` already runs on the same files and you accept its blanket style rule.
