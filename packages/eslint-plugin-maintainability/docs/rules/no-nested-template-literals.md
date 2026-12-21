---
title: no-nested-template-literals
description: Disallow a template literal with substitutions inside another template literal.
tags: ['maintainability', 'readability']
category: quality
autofix: false
---

> **Keywords:** no-nested-template-literals, ESLint rule, oxlint

<!-- @rule-summary -->

Backticks inside `${}` are hard to read. Name the inner string first.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                |
| **Auto-Fix** | None                                                                                               |
| **Category** | Maintainability                                                                                    |
| **Same as**  | [`sonarjs/no-nested-template-literals`](https://sonarsource.github.io/rspec/#/rspec/?search=S4624) |

## Examples

### ❌ Incorrect

```js
const s = `a ${`b ${c}`}`;
```

### ✅ Correct

```js
const inner = `b ${c}`;
const s = `a ${inner}`;
```

## Options

This rule has no options.

## Known False Negatives

An inner template without substitutions, and an inner template that starts on a different line than the one the outer template ends on.

## When Not To Use It

Turn it off if `sonarjs/no-nested-template-literals` already runs on the same files.
