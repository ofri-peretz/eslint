---
title: no-fixme-tag
description: 'Disallow `FIXME` comments.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** no-fixme-tag, ESLint rule, oxlint

<!-- @rule-summary -->

Disallow `FIXME` comments.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                             |
| ------------ | ----------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                 |
| **Auto-Fix** | None                                                                                |
| **Category** | Conventions                                                                         |
| **Same as**  | [`sonarjs/fixme-tag`](https://sonarsource.github.io/rspec/#/rspec/S1134/javascript) |

## Examples

### ❌ Incorrect

```js
// FIXME: wrong rounding
```

### ✅ Correct

```js
// Rounds half up; see docs/rounding.md
```

## Options

This rule has no options.

## Known False Negatives

- `eslint-disable` and `eslint-enable` directives.
- Words that merely contain `fixme`.

## When Not To Use It

Turn it off if `sonarjs/fixme-tag` already runs on the same files.
