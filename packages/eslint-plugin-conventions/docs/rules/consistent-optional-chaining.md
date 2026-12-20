---
title: consistent-optional-chaining
description: 'Disallow a redundant `?.` after the same reference was already checked, and an unchecked access after an `||` check.'
tags: ['conventions']
category: quality
autofix: true
---

> **Keywords:** consistent-optional-chaining, ESLint rule, oxlint

<!-- @rule-summary -->

Disallow a redundant `?.` after the same reference was already checked, and an unchecked access after an `||` check.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                  |
| **Auto-Fix** | Suggestion                                                                                                                                           |
| **Category** | Conventions                                                                                                                                          |
| **Same as**  | [`unicorn/consistent-optional-chaining`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-optional-chaining.md) |

## Examples

### ❌ Incorrect

```js
a && a?.b;
```

### ✅ Correct

```js
a && a.b;
```

## Options

This rule has no options.

## Known False Negatives

- Bases that are not a plain identifier or `this` member chain.
- References checked in a separate statement.

## When Not To Use It

Turn it off if [`unicorn/consistent-optional-chaining`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-optional-chaining.md) already runs on the same files.
