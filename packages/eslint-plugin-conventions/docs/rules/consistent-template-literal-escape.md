---
title: consistent-template-literal-escape
description: 'A literal `${` in a template is escaped as `\${`.'
tags: ['conventions']
category: quality
autofix: true
---

> **Keywords:** consistent-template-literal-escape, ESLint rule, oxlint

<!-- @rule-summary -->

A literal `${` in a template is escaped as `\${`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                      |
| ------------ | -------------------------------------------- |
| **Severity** | Low                                          |
| **Auto-Fix** | Yes                                          |
| **Category** | Conventions                                  |
| **Same as**  | `unicorn/consistent-template-literal-escape` |

## Examples

### ❌ Incorrect

```ts
const a = `$\{name}`;
```

### ✅ Correct

```ts
const a = `\${name}`;
```

## Options

This rule has no options.

## Known False Negatives

- Tagged templates are left alone, because the tag reads the raw text.

## When Not To Use It

Turn it off if you do not care how a literal `${` is escaped.
