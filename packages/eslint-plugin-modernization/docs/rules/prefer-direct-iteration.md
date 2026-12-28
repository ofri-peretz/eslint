---
title: prefer-direct-iteration
description: 'Prefer iterating a collection directly over calling the method that is already its default iterator.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-direct-iteration, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer iterating a collection directly over calling the method that is already its default iterator.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Warning (modern JavaScript)                                                                                                                |
| **Auto-Fix** | ✅ Fixable                                                                                                                                 |
| **Category** | Modernization                                                                                                                              |
| **Same as**  | [`unicorn/prefer-direct-iteration`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-direct-iteration.md) |

## Rule Details

`Array#values()`, `Map#entries()`, `Set#values()`/`keys()`, `FormData#entries()`, `URLSearchParams#entries()` and typed array `values()` are the default iterators. Reported in `for…of`, `yield*`, spread, `new Map`/`Set`/typed array, `Array.from`, `Object.fromEntries` and `Promise.all`-style calls when the receiver is known from types, a constructor, a literal, an annotation or a `const` initializer. It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```js
for (const item of set.values()) use(item);
for (const [key, value] of map.entries()) use(key, value);
```

### ✅ Correct

```js
for (const item of set) use(item);
for (const [key, value] of map) use(key, value);
```

## Options

This rule has no options.

## When Not To Use It

Turn it off if you prefer the explicit method for readability.

## Known False Negatives

- Receivers whose type is neither written in the file nor provided by the type checker.
