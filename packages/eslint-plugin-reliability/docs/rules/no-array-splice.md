---
title: no-array-splice
description: Prefer `toSpliced()` on a local array nothing else holds
tags: ['reliability']
category: quality
autofix: false
---

> **Keywords:** no-array-splice, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

On a fresh local array with no other reference, `x = x.toSpliced(…)` behaves the same as `splice` and keeps the data immutable.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                                     |
| **Auto-Fix** | No                                                                                                                         |
| **Category** | Reliability                                                                                                                |
| **Same as**  | [`unicorn/no-array-splice`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-array-splice.md) |

## Examples

### ❌ Incorrect

```js
let steps = [...defaults];
steps.splice(1, 1);
```

### ✅ Correct

```js
let steps = [...defaults];
steps = steps.toSpliced(1, 1);
```

## What is not reported

- A used result, a shared, exported or parameter array, or calls `push`/`pop`/`shift`/`unshift` express.

## Options

This rule has no options.

## Known False Negatives

- A fresh array built by spreading into a helper or by `slice()`.

## When Not To Use It

Turn it off if `unicorn/no-array-splice` already runs on the same files.
