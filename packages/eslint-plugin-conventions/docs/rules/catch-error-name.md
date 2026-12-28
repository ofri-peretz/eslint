---
title: catch-error-name
description: 'Caught errors and rejection handlers use one parameter name.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** catch-error-name, ESLint rule, oxlint

<!-- @rule-summary -->

Caught errors and rejection handlers use one parameter name.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                    |
| ------------ | -------------------------- |
| **Severity** | Low                        |
| **Auto-Fix** | None                       |
| **Category** | Conventions                |
| **Same as**  | `unicorn/catch-error-name` |

## Examples

### ❌ Incorrect

```ts
try {
  run();
} catch (e) {
  log(e);
}
```

### ✅ Correct

```ts
try {
  run();
} catch (error) {
  log(error);
}
```

## Options

`name` (string, default `error`) is the expected name; a name ending in it, such as `readError`, also passes. `ignore` (string array) lists patterns of other names to accept.

## Known False Negatives

- A handler passed by name, such as `.catch(onFailure)`, is not opened.
- A `.catch()` handler parameter called `ctx` or `context` is left alone, because schema libraries use `.catch()` too.

## When Not To Use It

Turn it off if your team has no house name for errors.
