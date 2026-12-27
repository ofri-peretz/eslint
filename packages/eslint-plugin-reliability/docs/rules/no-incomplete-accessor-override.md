---
title: no-incomplete-accessor-override
description: 'Disallow overriding only one half of an inherited getter and setter'
tags: ['reliability', 'classes']
category: quality
autofix: false
---

> **Keywords:** no-incomplete-accessor-override, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

A subclass that defines only `get value` replaces the whole property: the inherited setter stops existing, and writes are ignored or throw.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | HIGH                                                                                                                                                       |
| **Auto-Fix** | No                                                                                                                                                         |
| **Category** | Quality                                                                                                                                                    |
| **Same as**  | [`unicorn/no-incomplete-accessor-override`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-incomplete-accessor-override.md) |

## Examples

### ❌ Incorrect

```ts
class Base {
  get v() {
    return this.x;
  }
  set v(x) {
    this.x = x;
  }
}
class Child extends Base {
  get v() {
    return 2;
  }
}
```

### ✅ Correct

```ts
class Child extends Base {
  get v() {
    return 2;
  }
  set v(x) {
    super.v = x;
  }
}
```

## What is not reported

- A superclass the file does not define (imported, a mixin call, a reassigned `let`).
- Classes with an unknown computed key or a decorator on the member.
- Private and symbol members, static `name` and `length`.

## Options

This rule has no options.

## Known False Negatives

Imported superclasses and accessors added with `Object.defineProperty`.

## When Not To Use It

Turn it off if you make properties read-only in a subclass on purpose.
