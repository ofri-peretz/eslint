---
title: no-useless-fallback-in-spread
description: Disallow an empty-object fallback in an object spread.
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-useless-fallback-in-spread, ESLint rule, oxlint

<!-- @rule-summary -->

`{...(x || {})}` and `{...(x ?? {})}` fall back to `{}`, but spreading `null` or `undefined` into an object already adds nothing.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                                                                    |
| **Auto-Fix** | None                                                                                                                                                   |
| **Category** | Maintainability                                                                                                                                        |
| **Same as**  | [`unicorn/no-useless-fallback-in-spread`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-fallback-in-spread.md) |

## Examples

### ❌ Incorrect

```js
const a = { ...(x || {}) };
const b = { ...(x ?? {}) };
```

### ✅ Correct

```js
const a = { ...x };
const b = { ...x };
```

## Options

This rule has no options.

## What is not reported

- Spreads in arrays and calls, where `null` is not allowed.
- Non-empty fallbacks such as `x || { a: 1 }`.
- `&&` fallbacks.
- A fallback whose empty object is not a literal (`x || Object.create(null)`).

## Known False Negatives

- `{...(x || {})}` where `x` may be `0`, `''` or `false`: all spread to nothing too, so it is reported, but the rule does not check that `x` is an object.
- A call in `x` is still evaluated once after the fix; nothing observable changes.

## When Not To Use It

Turn it off if the fallback documents that `x` may be missing.
