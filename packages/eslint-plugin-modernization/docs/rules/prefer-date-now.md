---
title: prefer-date-now
description: 'Prefer `Date.now()` over creating a `Date` object only to read its timestamp.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-date-now, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `Date.now()` over creating a `Date` object only to read its timestamp.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                                |
| **Auto-Fix** | Yes                                                                                                                        |
| **Category** | Modernization                                                                                                              |
| **Same as**  | [`unicorn/prefer-date-now`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-date-now.md) |

## Examples

### ❌ Incorrect

```js
const start = new Date().getTime();
```

### ✅ Correct

```js
const start = Date.now();
```

## Options

This rule has no options.

## Known False Negatives

- A `Date` held in a variable (`const d = new Date(); d.getTime()`).
- `new Date() * 1` and `new Date() - 0`.

## When Not To Use It

Turn it off if `unicorn/prefer-date-now` already runs on the same files.
