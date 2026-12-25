---
title: consistent-class-member-order
description: 'Class members are declared in one group order.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** consistent-class-member-order, ESLint rule, oxlint

<!-- @rule-summary -->

Class members are declared in one group order.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                 |
| ------------ | --------------------------------------- |
| **Severity** | Low                                     |
| **Auto-Fix** | None                                    |
| **Category** | Conventions                             |
| **Same as**  | `unicorn/consistent-class-member-order` |

## Examples

### ❌ Incorrect

```ts
class User {
  save() {}
  name = '';
}
```

### ✅ Correct

```ts
class User {
  name = '';
  save() {}
}
```

## Options

`order` (array) lists groups in order: `static-field`, `static-block`, `static-method`, `private-field`, `public-field`, `constructor`, `private-method`, `public-method`. A group left out may appear anywhere.

## Known False Negatives

- Only the first member out of order is reported for a class.
- A static field declared after a static block keeps its place when its value is not a literal.

## When Not To Use It

Turn it off if your team groups members by feature.
