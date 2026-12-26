---
title: consistent-boolean-name
description: 'Names that hold or return a boolean read as a question.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** consistent-boolean-name, ESLint rule, oxlint

<!-- @rule-summary -->

Names that hold or return a boolean read as a question.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                           |
| ------------ | --------------------------------- |
| **Severity** | Low                               |
| **Auto-Fix** | None                              |
| **Category** | Conventions                       |
| **Same as**  | `unicorn/consistent-boolean-name` |

## Examples

### ❌ Incorrect

```ts
const open = true;
```

### ✅ Correct

```ts
const isOpen = true;
```

## Options

`prefixes` (string array) replaces the accepted prefixes (`is`, `has`, `can`, `should` and others). `checkProperties` (boolean, default `false`) also checks class members and type members. `ignore` (string array) lists patterns of names to accept.

## Known False Negatives

- Without type information, a value returned by a call is not known to be a boolean.

## When Not To Use It

Turn it off if your codebase has no naming convention for booleans.
