---
title: no-invalid-dom-token
description: Disallow empty DOM tokens and tokens containing whitespace
tags: ['reliability', 'platform-apis']
category: quality
autofix: false
---

> **Keywords:** no-invalid-dom-token, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

Disallow empty DOM tokens and tokens containing whitespace.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Medium                                                                                                                               |
| **Auto-Fix** | No                                                                                                                                   |
| **Category** | Reliability                                                                                                                          |
| **Same as**  | [`unicorn/no-invalid-dom-token`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-dom-token.md) |

## Examples

### ❌ Incorrect

```js
element.classList.add('primary active');
element.classList.remove('');
```

### ✅ Correct

```js
element.classList.add('primary', 'active');
```

## What is not reported

- A receiver that is not a known token-list property and, without type information, not typed `DOMTokenList`.

## Options

This rule has no options.

## Known False Negatives

- A token built at runtime is not evaluated beyond consts and template text.

## When Not To Use It

Turn it off if `unicorn/no-invalid-dom-token` already runs on the same files.
