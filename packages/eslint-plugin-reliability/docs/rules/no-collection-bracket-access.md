---
title: no-collection-bracket-access
description: Disallow bracket access to keyed collection entries
tags: ['reliability']
category: quality
autofix: false
---

> **Keywords:** no-collection-bracket-access, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`map["key"]` is an object property, not an entry: `get`, `has`, `size` and iteration do not see it.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                                                               |
| **Auto-Fix** | No                                                                                                                                                   |
| **Category** | Reliability                                                                                                                                          |
| **Same as**  | [`unicorn/no-collection-bracket-access`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-collection-bracket-access.md) |

## Examples

### ❌ Incorrect

```js
const cache = new Map();
cache[id] = user;
```

### ✅ Correct

```js
const cache = new Map();
cache.set(id, user);
```

## What is not reported

- Real members (`map["size"]`, `map[Symbol.iterator]`), subclasses and intersections.

## Options

This rule has no options.

## Known False Negatives

- A collection received from another module, without type information.

## When Not To Use It

Turn it off if `unicorn/no-collection-bracket-access` already runs on the same files.
