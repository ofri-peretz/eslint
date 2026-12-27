---
title: no-static-only-class
description: 'A class with only static members is an object instead.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** no-static-only-class, ESLint rule, oxlint

<!-- @rule-summary -->

A class with only static members is an object instead.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                        |
| ------------ | ------------------------------ |
| **Severity** | Low                            |
| **Auto-Fix** | None                           |
| **Category** | Conventions                    |
| **Same as**  | `unicorn/no-static-only-class` |

## Examples

### ❌ Incorrect

```ts
class Utils {
  static parse(text) {
    return JSON.parse(text);
  }
}
```

### ✅ Correct

```ts
const utils = {
  parse: (text) => JSON.parse(text),
};
```

## Options

This rule has no options.

## Known False Negatives

- Classes with a superclass, decorators, private or `readonly` members are left alone.

## When Not To Use It

Turn it off if you use static classes as namespaces.
