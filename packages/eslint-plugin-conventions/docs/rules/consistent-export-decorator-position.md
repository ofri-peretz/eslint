---
title: consistent-export-decorator-position
description: 'Decorators of an exported class sit in one position relative to export.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** consistent-export-decorator-position, ESLint rule, oxlint

<!-- @rule-summary -->

Decorators of an exported class sit in one position relative to export.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                        |
| ------------ | ---------------------------------------------- |
| **Severity** | Low                                            |
| **Auto-Fix** | None                                           |
| **Category** | Conventions                                    |
| **Same as**  | `unicorn/consistent-export-decorator-position` |

## Examples

### ❌ Incorrect

```ts
export
@Component({ selector: 'a' })
class A {}
```

### ✅ Correct

```ts
@Component({ selector: 'a' })
export class A {}
```

## Options

A string option: `'above'` (default), `'before'` (same line, before `export`) or `'after'`.

## Known False Negatives

- Only decorators of exported class declarations are checked.

## When Not To Use It

Turn it off if you do not use decorators.
