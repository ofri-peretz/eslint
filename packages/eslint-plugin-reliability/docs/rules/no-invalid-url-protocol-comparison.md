---
title: no-invalid-url-protocol-comparison
description: Disallow comparing `URL#protocol` with a string it can never equal
tags: ['reliability', 'platform-apis']
category: quality
autofix: true
---

> **Keywords:** no-invalid-url-protocol-comparison, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

Disallow comparing `URL#protocol` with a string it can never equal.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                                                                           |
| **Auto-Fix** | Yes                                                                                                                                                              |
| **Category** | Reliability                                                                                                                                                      |
| **Same as**  | [`unicorn/no-invalid-url-protocol-comparison`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-url-protocol-comparison.md) |

## Examples

### ❌ Incorrect

```js
if (new URL(input).protocol === 'https') {
}
```

### ✅ Correct

```js
if (new URL(input).protocol === 'https:') {
}
```

## What is not reported

- A receiver not proven to be a `URL` or `location`.

## Options

This rule has no options.

## Known False Negatives

- A `URL` received from an untyped parameter.

## When Not To Use It

Turn it off if `unicorn/no-invalid-url-protocol-comparison` already runs on the same files.
