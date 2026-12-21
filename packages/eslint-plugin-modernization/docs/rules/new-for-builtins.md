---
title: new-for-builtins
description: 'Require `new` for object-like built-ins and forbid it for primitive wrappers.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** new-for-builtins, ESLint rule, oxlint

<!-- @rule-summary -->

Require `new` for object-like built-ins and forbid it for primitive wrappers.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                                  |
| **Auto-Fix** | Yes                                                                                                                          |
| **Category** | Modernization                                                                                                                |
| **Same as**  | [`unicorn/new-for-builtins`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/new-for-builtins.md) |

## Examples

### ❌ Incorrect

```js
const cache = Map();
const name = new String('x');
```

### ✅ Correct

```js
const cache = new Map();
const name = String('x');
```

## Options

This rule has no options.

## Known False Negatives

- Constructors reached through a member expression (`globalThis.Map()`).
- Shadowed names: a local function called `Map` is treated as the built-in.

## When Not To Use It

Turn it off if `unicorn/new-for-builtins` already runs on the same files.
