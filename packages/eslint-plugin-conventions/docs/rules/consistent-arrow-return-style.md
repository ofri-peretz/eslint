---
title: consistent-arrow-return-style
description: 'A multiline arrow body uses a block, and a one-line return does not.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** consistent-arrow-return-style, ESLint rule, oxlint

<!-- @rule-summary -->

A multiline arrow body uses a block, and a one-line return does not.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                 |
| ------------ | --------------------------------------- |
| **Severity** | Low                                     |
| **Auto-Fix** | None                                    |
| **Category** | Conventions                             |
| **Same as**  | `unicorn/consistent-arrow-return-style` |

## Examples

### ❌ Incorrect

```ts
const id = (user) => {
  return user.id;
};
```

### ✅ Correct

```ts
const id = (user) => user.id;
```

## Options

`multiline` (`explicit` or `ignore`, default `explicit`) asks for a block around a multiline body. `singleLine` (`implicit` or `ignore`, default `implicit`) asks for no block around a one-line return.

## Known False Negatives

- Arrays, objects, functions, JSX and template literals may span lines without a block.

## When Not To Use It

Turn it off if your team picks the body style case by case.
