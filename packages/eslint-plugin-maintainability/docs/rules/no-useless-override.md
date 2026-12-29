---
title: no-useless-override
description: Disallow class members that only call `super` with the same arguments
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-useless-override, ESLint rule, oxlint

<!-- @rule-summary -->

A method that only forwards `...args` to the same `super` method says what inheritance already does.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                |
| **Auto-Fix** | None                                                                                                                               |
| **Category** | Maintainability                                                                                                                    |
| **Same as**  | [`unicorn/no-useless-override`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-override.md) |

## Examples

### ❌ Incorrect

```js
class B extends A {
  run(...args) {
    return super.run(...args);
  }
}
```

### ✅ Correct

```js
class B extends A {}
```

## Options

This rule has no options.

## What is not reported

- Anything that can change the signature: named parameters, accessibility modifiers, decorators, a return type or `async`.
- Constructors, which belong to `no-useless-constructor`.
- TypeScript without type information, or whose types differ from the parent's.

## Known False Negatives

- Named parameters or `arguments` forwarded one to one.

## When Not To Use It

Turn it off where the team accepts this pattern on purpose.
