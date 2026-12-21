---
title: throw-new-error
description: 'Require `new` when throwing a built-in error.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** throw-new-error, ESLint rule, oxlint

<!-- @rule-summary -->

Require `new` when throwing a built-in error.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                                |
| **Auto-Fix** | Yes                                                                                                                        |
| **Category** | Modernization                                                                                                              |
| **Same as**  | [`unicorn/throw-new-error`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/throw-new-error.md) |

## Examples

### ❌ Incorrect

```js
throw Error('unreachable');
```

### ✅ Correct

```js
throw new Error('unreachable');
```

## Options

This rule has no options.

## Known False Negatives

- User-defined error classes called without `new` (`throw MyError()`), since a name alone does not prove the value is a class.
- Errors built in a variable first (`const e = Error("x"); throw e`).

## When Not To Use It

Turn it off if `unicorn/throw-new-error` already runs on the same files.
