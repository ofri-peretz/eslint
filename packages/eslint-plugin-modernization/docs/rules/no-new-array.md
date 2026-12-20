---
title: no-new-array
description: 'Disallow `new Array(x)` with a single argument.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** no-new-array, ESLint rule, oxlint

<!-- @rule-summary -->

Disallow `new Array(x)` with a single argument.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                          |
| **Auto-Fix** | Yes                                                                                                                  |
| **Category** | Modernization                                                                                                        |
| **Same as**  | [`unicorn/no-new-array`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-new-array.md) |

## Examples

### ❌ Incorrect

```js
const slots = new Array(count);
```

### ✅ Correct

```js
const slots = Array.from({ length: count });
```

## Options

This rule has no options.

## Known False Negatives

- `Array(n)` called without `new`.
- An argument that is a number at runtime but not a literal is offered both rewrites; the rule cannot know which one was meant.

## When Not To Use It

Turn it off if `unicorn/no-new-array` already runs on the same files.
