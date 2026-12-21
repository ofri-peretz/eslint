---
title: prefer-reflect-apply
description: 'Prefer `Reflect.apply()` over `Function#apply()`.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-reflect-apply, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `Reflect.apply()` over `Function#apply()`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Warning (modern JavaScript)                                                                                                          |
| **Auto-Fix** | Yes                                                                                                                                  |
| **Category** | Modernization                                                                                                                        |
| **Same as**  | [`unicorn/prefer-reflect-apply`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-reflect-apply.md) |

## Examples

### ❌ Incorrect

```js
const result = handler.apply(context, args);
```

### ✅ Correct

```js
const result = Reflect.apply(handler, context, args);
```

## Options

This rule has no options.

## Known False Negatives

- `apply` reached through a computed name or an alias.
- Calls with a spread argument, and `fn.apply(thisArg)` without an argument list.
- Any object with its own two-argument `apply` method is reported too, because the rule does not know types.

## When Not To Use It

Turn it off if `unicorn/prefer-reflect-apply` already runs on the same files.
