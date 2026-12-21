---
title: prefer-string-trim-start-end
description: 'Prefer `trimStart()` and `trimEnd()` over the legacy `trimLeft()` and `trimRight()`.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-string-trim-start-end, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `trimStart()` and `trimEnd()` over the legacy `trimLeft()` and `trimRight()`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                                                          |
| **Auto-Fix** | Yes                                                                                                                                                  |
| **Category** | Modernization                                                                                                                                        |
| **Same as**  | [`unicorn/prefer-string-trim-start-end`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-string-trim-start-end.md) |

## Examples

### ❌ Incorrect

```js
const out = input.trimLeft().trimRight();
```

### ✅ Correct

```js
const out = input.trimStart().trimEnd();
```

## Options

This rule has no options.

## Known False Negatives

- Calls through an alias (`const t = s.trimLeft; t.call(s)`) and computed access (`s["trimLeft"]()`).

## When Not To Use It

Turn it off if `unicorn/prefer-string-trim-start-end` already runs on the same files.
