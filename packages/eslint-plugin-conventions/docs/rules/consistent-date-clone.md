---
title: consistent-date-clone
description: 'Disallow `new Date(date.getTime())`; pass the date itself.'
tags: ['conventions']
category: quality
autofix: true
---

> **Keywords:** consistent-date-clone, ESLint rule, oxlint

<!-- @rule-summary -->

Disallow `new Date(date.getTime())`; pass the date itself.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                    |
| **Auto-Fix** | Auto-fix                                                                                                                               |
| **Category** | Conventions                                                                                                                            |
| **Same as**  | [`unicorn/consistent-date-clone`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-date-clone.md) |

## Examples

### ❌ Incorrect

```js
const copy = new Date(date.getTime());
```

### ✅ Correct

```js
const copy = new Date(date);
```

## Options

This rule has no options.

## Known False Negatives

- A `getTime()` call with arguments.
- `new Date(+date)` and `new Date(Number(date))`.
- A `getTime` call on something that is not a `Date` (it cannot be told apart without types).

## When Not To Use It

Turn it off if [`unicorn/consistent-date-clone`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-date-clone.md) already runs on the same files.
