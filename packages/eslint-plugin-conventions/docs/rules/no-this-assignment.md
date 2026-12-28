---
title: no-this-assignment
description: 'this is not copied into a variable.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** no-this-assignment, ESLint rule, oxlint

<!-- @rule-summary -->

this is not copied into a variable.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                      |
| ------------ | ---------------------------- |
| **Severity** | Low                          |
| **Auto-Fix** | None                         |
| **Category** | Conventions                  |
| **Same as**  | `unicorn/no-this-assignment` |

## Examples

### ❌ Incorrect

```ts
const self = this;
setTimeout(function () {
  self.run();
});
```

### ✅ Correct

```ts
setTimeout(() => this.run());
```

## Options

This rule has no options.

## Known False Negatives

- Destructuring from `this` is accepted.

## When Not To Use It

Turn it off in code that must avoid arrow functions.
