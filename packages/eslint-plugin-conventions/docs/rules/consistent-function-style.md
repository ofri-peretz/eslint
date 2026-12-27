---
title: consistent-function-style
description: 'Functions use one syntax per role.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** consistent-function-style, ESLint rule, oxlint

<!-- @rule-summary -->

Functions use one syntax per role.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                             |
| ------------ | ----------------------------------- |
| **Severity** | Low                                 |
| **Auto-Fix** | None                                |
| **Category** | Conventions                         |
| **Same as**  | `unicorn/consistent-function-style` |

## Examples

### ❌ Incorrect

```ts
const add = (a, b) => a + b;
```

### ✅ Correct

```ts
function add(a, b) {
  return a + b;
}
```

## Options

An object with one style per role: `namedFunctions` (default `declaration`), `namedExports`, `defaultExport`, `callbacks` and `objectProperties` (default `ignore`). A style is `declaration`, `function-expression`, `arrow-function`, `method` or `ignore`.

## Known False Negatives

- A function that uses `this`, `super`, `arguments` or `new.target` is left alone when rewriting would change what they mean.
- A constant with a type annotation is not asked to become a declaration.

## When Not To Use It

Turn it off if your team does not care which function syntax is used.
