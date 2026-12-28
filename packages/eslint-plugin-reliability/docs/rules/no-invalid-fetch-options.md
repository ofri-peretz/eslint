---
title: no-invalid-fetch-options
description: Disallow a `body` on a `GET` or `HEAD` request
tags: ['reliability', 'platform-apis']
category: quality
autofix: false
---

> **Keywords:** no-invalid-fetch-options, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

Disallow a `body` on a `GET` or `HEAD` request.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                                                       |
| **Auto-Fix** | No                                                                                                                                           |
| **Category** | Reliability                                                                                                                                  |
| **Same as**  | [`unicorn/no-invalid-fetch-options`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-fetch-options.md) |

## Examples

### ❌ Incorrect

```js
fetch('/users', { body: JSON.stringify(user) });
```

### ✅ Correct

```js
fetch('/users', { method: 'POST', body: JSON.stringify(user) });
```

## What is not reported

- A method or input the source does not prove: an identifier URL with no `method`, or options from a variable or spread.

## Options

This rule has no options.

## Known False Negatives

- Options objects held in variables.

## When Not To Use It

Turn it off if `unicorn/no-invalid-fetch-options` already runs on the same files.
