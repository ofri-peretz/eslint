---
title: no-useless-concat
description: Disallow concatenating two string literals on one line
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-useless-concat, ESLint rule, oxlint

<!-- @rule-summary -->

Two string literals concatenated on one line are one string.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                                            |
| **Auto-Fix** | None                                                                                                                           |
| **Category** | Maintainability                                                                                                                |
| **Same as**  | [`unicorn/no-useless-concat`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-concat.md) |

## Examples

### ❌ Incorrect

```js
const s = 'a' + 'b';
```

### ✅ Correct

```js
const s = 'ab';
```

## Options

This rule has no options.

## What is not reported

- Strings split across lines.
- A join that would create a `${` placeholder.

## Known False Negatives

- Concatenation with a constant declared elsewhere.

## When Not To Use It

Turn it off where the team accepts this pattern on purpose.
