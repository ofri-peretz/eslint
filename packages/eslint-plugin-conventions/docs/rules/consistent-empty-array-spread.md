---
title: consistent-empty-array-spread
description: 'Require the empty fallback of an array spread to match the other branch (`[]` for arrays, `""` for strings).'
tags: ['conventions']
category: quality
autofix: true
---

> **Keywords:** consistent-empty-array-spread, ESLint rule, oxlint

<!-- @rule-summary -->

Require the empty fallback of an array spread to match the other branch (`[]` for arrays, `""` for strings).
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                                                                    |
| **Auto-Fix** | Auto-fix                                                                                                                                               |
| **Category** | Conventions                                                                                                                                            |
| **Same as**  | [`unicorn/consistent-empty-array-spread`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-empty-array-spread.md) |

## Examples

### ❌ Incorrect

```js
const all = [...(cond ? [1] : '')];
```

### ✅ Correct

```js
const all = [...(cond ? [1] : [])];
```

## Options

This rule has no options.

## Known False Negatives

- Branches whose type is not visible from the syntax (identifiers, calls).
- Logical fallbacks such as `[...(a || "")]`.

## When Not To Use It

Turn it off if [`unicorn/consistent-empty-array-spread`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-empty-array-spread.md) already runs on the same files.
