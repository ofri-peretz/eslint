---
title: no-accessor-recursion
description: Disallow a getter that reads its own property, or a setter that writes it, through `this`.
tags: ['reliability', 'classes']
category: quality
autofix: false
---

> **Keywords:** no-accessor-recursion, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

A getter that reads `this.x` calls itself, and a setter that assigns `this.x` calls itself. Both recurse until the stack overflows. The rule reports the access.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | High                                                                                                                                   |
| **Auto-Fix** | No                                                                                                                                     |
| **Category** | Reliability                                                                                                                            |
| **Same as**  | [`unicorn/no-accessor-recursion`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-accessor-recursion.md) |

## Examples

### ❌ Incorrect

```ts
class A {
  get value() {
    return this.value;
  }
  set value(v) {
    this.value = v;
  }
}
```

### ✅ Correct

```ts
class A {
  #value = 0;
  get value() {
    return this.#value;
  }
  set value(v) {
    this.#value = v;
  }
}
```

## What is not reported

- `this.#x` inside an accessor named `x`: a private name is a different key.
- A nested `function` or class body, which has its own `this`.
- A setter that reads its own getter, and a getter that assigns (that calls the setter once).

## Options

This rule has no options.

## Known False Negatives

- A recursive access through an alias of `this`, or through a computed key that is not a literal.

## When Not To Use It

Turn it off if `unicorn/no-accessor-recursion` already runs on the same files.
