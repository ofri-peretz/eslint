---
title: prefer-export-from
description: 'Prefer `export … from` over importing a binding only to export it.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** prefer-export-from, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `export … from` over importing a binding only to export it.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                              |
| **Auto-Fix** | None                                                                                                                             |
| **Category** | Conventions                                                                                                                      |
| **Same as**  | [`unicorn/prefer-export-from`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-export-from.md) |

## Examples

### ❌ Incorrect

```js
import { a } from 'x';
export { a };
```

### ✅ Correct

```js
export { a } from 'x';
```

## Options

- `checkUsedVariables` (boolean, default `true`): also report an import that the module uses elsewhere, not only one that is only re-exported.

## Known False Negatives

- Bindings declared locally.
- Type-only imports.
- With `checkUsedVariables: false`, bindings the module also uses.

## When Not To Use It

Turn it off if `unicorn/prefer-export-from` already runs on the same files.
