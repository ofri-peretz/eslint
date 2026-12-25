---
title: file-header
description: 'A file starts with a header comment matching a configured format.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** file-header, ESLint rule, oxlint

<!-- @rule-summary -->

A file starts with a header comment matching a configured format.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details               |
| ------------ | --------------------- |
| **Severity** | Low                   |
| **Auto-Fix** | None                  |
| **Category** | Conventions           |
| **Same as**  | `sonarjs/file-header` |

## Examples

### ❌ Incorrect

```ts
// with { headerFormat: 'Copyright Acme' }
const a = 1;
```

### ✅ Correct

```ts
// Copyright Acme
const a = 1;
```

## Options

`headerFormat` (string, unset) is the comment text required at the top; the rule reports nothing until it is set. `isRegularExpression` (boolean, default `false`) reads it as a pattern.

## Known False Negatives

- Only the first comment before the code is checked.

## When Not To Use It

Leave it off if your files carry no licence or ownership header.
