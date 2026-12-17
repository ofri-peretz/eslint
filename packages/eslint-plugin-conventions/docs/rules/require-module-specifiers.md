---
title: require-module-specifiers
description: "Disallow `import {} from 'x'` and `export {} from 'x'`."
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** require-module-specifiers, ESLint rule, oxlint

<!-- @rule-summary -->

Disallow `import {} from 'x'` and `export {} from 'x'`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                            |
| **Auto-Fix** | None                                                                                                                                           |
| **Category** | Conventions                                                                                                                                    |
| **Same as**  | [`unicorn/require-module-specifiers`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/require-module-specifiers.md) |

## Examples

### ❌ Incorrect

```js
import {} from 'x';
export {} from 'y';
```

### ✅ Correct

```js
import 'x';
import { a } from 'x';
```

## Options

This rule has no options.

## Known False Negatives

- `import 'x'`, the side-effect import.
- A bare `export {}`, which marks a file as a module.

## When Not To Use It

Turn it off if `unicorn/require-module-specifiers` already runs on the same files.
