---
title: escape-case
description: 'Hex digits in escape sequences use one case.'
tags: ['conventions']
category: quality
autofix: true
---

> **Keywords:** escape-case, ESLint rule, oxlint

<!-- @rule-summary -->

Hex digits in escape sequences use one case.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details               |
| ------------ | --------------------- |
| **Severity** | Low                   |
| **Auto-Fix** | Yes                   |
| **Category** | Conventions           |
| **Same as**  | `unicorn/escape-case` |

## Examples

### ❌ Incorrect

```ts
const a = '\xa9';
```

### ✅ Correct

```ts
const a = '\xA9';
```

## Options

A string option: `'uppercase'` (default) or `'lowercase'`.

## Known False Negatives

- Tagged templates and JSX attribute strings are left alone.

## When Not To Use It

Turn it off if you do not care about the case of escape digits.
