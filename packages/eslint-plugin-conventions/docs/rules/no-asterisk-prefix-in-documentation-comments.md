---
title: no-asterisk-prefix-in-documentation-comments
description: 'Documentation comments have no leading asterisks.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** no-asterisk-prefix-in-documentation-comments, ESLint rule, oxlint

<!-- @rule-summary -->

Documentation comments have no leading asterisks.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                |
| ------------ | ------------------------------------------------------ |
| **Severity** | Low                                                    |
| **Auto-Fix** | None                                                   |
| **Category** | Conventions                                            |
| **Same as**  | `unicorn/no-asterisk-prefix-in-documentation-comments` |

## Examples

### ❌ Incorrect

```ts
/**
 * Adds two numbers.
 */
```

### ✅ Correct

```ts
/**
  Adds two numbers.
*/
```

## Options

This rule has no options.

## Known False Negatives

- A comment is reported only when every inner line starts with an asterisk.

## When Not To Use It

Turn it off if your team writes JSDoc with asterisks, which most editors insert.
