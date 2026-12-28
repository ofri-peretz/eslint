---
title: prefer-combined-guards
description: 'Prefer one guard with `||` over consecutive `if` statements that exit the same way.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-combined-guards, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer one guard with `||` over consecutive `if` statements that exit the same way.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                                              |
| **Auto-Fix** | ✅ Fixable when there are no comments from the first guard to the end of the second                                                      |
| **Category** | Modernization                                                                                                                            |
| **Same as**  | [`unicorn/prefer-combined-guards`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-combined-guards.md) |

## Rule Details

Report consecutive `if` statements without `else` that end in the same exit (`return`, `throw`, `break`, `continue`, `process.exit()`). Short-circuit order is preserved. By default both bodies hold only the exit and neither test uses `&&`, `??`, a conditional or an assignment. With types, every reference must have the same type in both bodies; in TypeScript without types, exits that reference a binding are left alone. It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```js
if (!user) return;
if (!user.active) return;
```

### ✅ Correct

```js
if (!user || !user.active) return;
```

## Options

### `checkCompoundConditions`

Also combine guards whose tests use `&&`, `??`, conditionals and the like. Default: `false`.

### `checkMultiStatementBodies`

Also combine guards that run the same statements before the exit. Default: `false`.

## When Not To Use It

Keep separate guards when each deserves its own comment or its own breakpoint.

## Known False Negatives

- Guards with different exits or different exit values.
- Guards separated by other statements.
- TypeScript files linted without type information are only reported when the exit references no binding.
