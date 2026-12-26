---
title: file-name-differ-from-class
description: "A file's default export is named after the file."
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** file-name-differ-from-class, ESLint rule, oxlint

<!-- @rule-summary -->

A file's default export is named after the file.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                               |
| ------------ | ------------------------------------- |
| **Severity** | Low                                   |
| **Auto-Fix** | None                                  |
| **Category** | Conventions                           |
| **Same as**  | `sonarjs/file-name-differ-from-class` |

## Examples

### ❌ Incorrect

```ts
// user-service.ts
export default class Account {}
```

### ✅ Correct

```ts
// user-service.ts
export default class UserService {}
```

## Options

No options. `index` files, framework route files (`[id]`, `+page`, `_app`) and `*.config` files are exempt.

## Known False Negatives

- Anonymous and object default exports are not checked.

## When Not To Use It

Turn it off if your file names describe a folder role rather than the export.
