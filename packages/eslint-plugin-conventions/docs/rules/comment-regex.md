---
title: comment-regex
description: 'Report comments that match a configured regular expression.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** comment-regex, ESLint rule, oxlint

<!-- @rule-summary -->

Report comments that match a configured regular expression.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                                |
| ------------ | -------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                    |
| **Auto-Fix** | None                                                                                   |
| **Category** | Conventions                                                                            |
| **Same as**  | [`sonarjs/comment-regex`](https://sonarsource.github.io/rspec/#/rspec/S124/javascript) |

## Examples

### ❌ Incorrect

```js
// FIXME: remove after the migration  (with regularExpression: "FIXME")
```

### ✅ Correct

```js
// Tracked in the issue board.
```

## Options

`regularExpression` (string) is matched against the text of every comment; the rule does nothing until it is set. `flags` (string) are its regular-expression flags. `message` (string) replaces the default report text. An invalid expression throws when the rule loads.

## Known False Negatives

- The rule is off until `regularExpression` is set.

## When Not To Use It

Turn it off if `no-warning-comments` already covers the terms you ban.
