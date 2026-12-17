---
title: require-module-attributes
description: 'Disallow an empty import attributes clause (`with {}`).'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** require-module-attributes, ESLint rule, oxlint

<!-- @rule-summary -->

Disallow an empty import attributes clause (`with {}`).
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                            |
| **Auto-Fix** | None                                                                                                                                           |
| **Category** | Conventions                                                                                                                                    |
| **Same as**  | [`unicorn/require-module-attributes`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/require-module-attributes.md) |

## Examples

### ❌ Incorrect

```js
import data from './data.json' with {};
```

### ✅ Correct

```js
import data from './data.json' with { type: 'json' };
```

## Options

This rule has no options.

## Known False Negatives

- Statements with no `with` clause.
- `import(x)` and `import(x, {})`.

## When Not To Use It

Turn it off if `unicorn/require-module-attributes` already runs on the same files.
