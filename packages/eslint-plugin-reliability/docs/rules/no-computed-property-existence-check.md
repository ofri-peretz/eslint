---
title: no-computed-property-existence-check
description: Disallow existence checks with a runtime key that the prototype also answers
tags: ['reliability']
category: quality
autofix: false
---

> **Keywords:** no-computed-property-existence-check, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`cache[key]` is truthy for `constructor`, `toString` and other inherited names even when nothing was stored.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                                                                               |
| **Auto-Fix** | No                                                                                                                                                                   |
| **Category** | Reliability                                                                                                                                                          |
| **Same as**  | [`unicorn/no-computed-property-existence-check`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-computed-property-existence-check.md) |

## Examples

### ❌ Incorrect

```js
if (cache[key]) return cache[key];
if (key in registry) run(key);
```

### ✅ Correct

```js
if (Object.hasOwn(cache, key)) return cache[key];
```

## What is not reported

- Literal and numeric keys, arrays, strings, collections, prototype-less objects and feature detection (`key in window`).

## Options

This rule has no options.

## Known False Negatives

- A check through `typeof o[k]` or a comparison with `undefined`.

## When Not To Use It

Turn it off if `unicorn/no-computed-property-existence-check` already runs on the same files.
