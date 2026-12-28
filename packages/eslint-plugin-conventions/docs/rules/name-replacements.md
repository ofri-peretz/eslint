---
title: name-replacements
description: 'Names are spelled out instead of abbreviated.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** name-replacements, ESLint rule, oxlint

<!-- @rule-summary -->

Names are spelled out instead of abbreviated.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                     |
| ------------ | --------------------------- |
| **Severity** | Low                         |
| **Auto-Fix** | None                        |
| **Category** | Conventions                 |
| **Same as**  | `unicorn/name-replacements` |

## Examples

### ❌ Incorrect

```ts
const btn = find();
```

### ✅ Correct

```ts
const button = find();
```

## Options

`replacements` maps a word to its long form, or to `false` to allow it. `allowList` lists whole names to accept.

## Known False Negatives

- Property names, imports and file names are not checked.
- The built-in word list is short on purpose; add your own words.

## When Not To Use It

Turn it off if your team likes short names.
