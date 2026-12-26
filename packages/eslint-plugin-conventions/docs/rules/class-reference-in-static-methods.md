---
title: class-reference-in-static-methods
description: 'Static methods refer to their own class and superclass in one way.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** class-reference-in-static-methods, ESLint rule, oxlint

<!-- @rule-summary -->

Static methods refer to their own class and superclass in one way.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                     |
| ------------ | ------------------------------------------- |
| **Severity** | Low                                         |
| **Auto-Fix** | None                                        |
| **Category** | Conventions                                 |
| **Same as**  | `unicorn/class-reference-in-static-methods` |

## Examples

### ❌ Incorrect

```ts
class Cache {
  static clear() {
    return Cache.store.clear();
  }
}
```

### ✅ Correct

```ts
class Cache {
  static clear() {
    return this.store.clear();
  }
}
```

## Options

`preferThis` (boolean, default `true`) asks for `this` instead of the class name. `preferSuper` (boolean, default `true`) asks for `super` instead of the superclass name. Set one to `false` to ask for the name.

## Known False Negatives

- Writes, private names and optional access are left alone.
- Static fields and static blocks are not checked.

## When Not To Use It

Turn it off if your team always names the class so that a method can be passed around unbound.
