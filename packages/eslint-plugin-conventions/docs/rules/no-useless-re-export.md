---
title: no-useless-re-export
description: "Disallow `export { a } from 'x'` next to `export * from 'x'`."
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** no-useless-re-export, ESLint rule, oxlint

<!-- @rule-summary -->

Disallow `export { a } from 'x'` next to `export * from 'x'`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                                                  |
| **Auto-Fix** | None                                                                                                                                 |
| **Category** | Conventions                                                                                                                          |
| **Same as**  | [`unicorn/no-useless-re-export`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-re-export.md) |

## Examples

### ❌ Incorrect

```js
export * from './api';
export { fetchUser } from './api';
```

### ✅ Correct

```js
export * from './api';
```

## Options

This rule has no options.

## Known False Negatives

- `default`, which `export *` never forwards.
- Renamed specifiers (`export { a as b } from 'x'`).
- Re-exports whose import attributes differ from the wildcard's.
- Value specifiers when the wildcard is `export type *`.

## When Not To Use It

Turn it off if `unicorn/no-useless-re-export` already runs on the same files.
