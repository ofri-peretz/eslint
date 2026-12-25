---
title: no-useless-delete-check
description: Disallow checking for a key before deleting it from a Map, Set or plain object.
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-useless-delete-check, ESLint rule, oxlint

<!-- @rule-summary -->

`if (m.has(k)) m.delete(k)` and `if (k in o) delete o[k]` check for something that `delete` already handles. Only `const` collections and `const` object literals are checked.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                                                        |
| **Auto-Fix** | None                                                                                                                                       |
| **Category** | Maintainability                                                                                                                            |
| **Same as**  | [`unicorn/no-useless-delete-check`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-delete-check.md) |

## Examples

### ❌ Incorrect

```js
const m = new Map();
if (m.has(key)) m.delete(key);

const o = { a: 1 };
if ('a' in o) delete o.a;
```

### ✅ Correct

```js
const m = new Map();
m.delete(key);

const o = { a: 1 };
delete o.a;
```

## Options

This rule has no options.

## What is not reported

- Receivers that are parameters, imports, members or `let` variables: `has` and `delete` may be user methods.
- An `else` branch, or a body with more than one statement.
- A different key in the check and in the delete.
- Objects with `__proto__` keys, and variable keys that are not declared `string` or `number`.
- A check whose result is used elsewhere (the `if` body does more than delete).

## Known False Negatives

- `const m = make(); if (m.has(k)) m.delete(k)` is not reported: `make()` may return a user class.
- `if (k in o) delete o[k]` with an untyped variable key `k` is not reported (`k` could be a symbol or have side effects).
- The rule assumes no `Object.setPrototypeOf(o, proxy)` after the declaration.

## When Not To Use It

Turn it off if the check is a deliberate guard for a user-defined collection whose `delete` is not idempotent.
