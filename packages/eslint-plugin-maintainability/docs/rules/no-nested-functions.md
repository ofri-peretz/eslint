---
title: no-nested-functions
description: Disallow functions nested more than a threshold deep.
tags: ['maintainability', 'readability']
category: quality
autofix: false
---

> **Keywords:** no-nested-functions, ESLint rule, oxlint

<!-- @rule-summary -->

Deeply nested callbacks are hard to follow and hide closures. Extract the inner functions.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                        |
| **Auto-Fix** | None                                                                                       |
| **Category** | Maintainability                                                                            |
| **Same as**  | [`sonarjs/no-nested-functions`](https://sonarsource.github.io/rspec/#/rspec/?search=S2004) |

## Examples

### ❌ Incorrect

```js
a(() => b(() => c(() => d(() => e(() => f())))));
```

### ✅ Correct

```js
const f1 = () => f();
// extract the inner levels
```

## Options

`threshold` (integer, default `5`): the deepest function nesting allowed.

## Known False Negatives

Option `threshold` (default 5, counting the function itself). `describe`/`it`/`test`/hook callbacks do not count.

## When Not To Use It

Turn it off if `sonarjs/no-nested-functions` already runs on the same files.
