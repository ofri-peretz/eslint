---
title: consistent-compound-words
description: 'Compound words are written as one word in identifiers.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** consistent-compound-words, ESLint rule, oxlint

<!-- @rule-summary -->

Compound words are written as one word in identifiers.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                             |
| ------------ | ----------------------------------- |
| **Severity** | Low                                 |
| **Auto-Fix** | None                                |
| **Category** | Conventions                         |
| **Same as**  | `unicorn/consistent-compound-words` |

## Examples

### ❌ Incorrect

```ts
const callBack = () => {};
```

### ✅ Correct

```ts
const callback = () => {};
```

## Options

`replacements` (object) adds or replaces split spellings; `false` removes one. `extendDefaults` (boolean, default `true`) keeps the built-in words. `checkProperties` (boolean, default `false`) also checks property names. `allow` (string array) lists names to accept.

## Known False Negatives

- Names imported from a package and shorthand destructured names are not checked, because someone else chose them.

## When Not To Use It

Turn it off if your domain writes these words as two.
