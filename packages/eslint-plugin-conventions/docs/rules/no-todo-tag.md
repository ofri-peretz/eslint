---
title: no-todo-tag
description: 'Disallow `TODO` comments that no ticket tracks.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** no-todo-tag, ESLint rule, oxlint

<!-- @rule-summary -->

Disallow `TODO` comments that no ticket tracks.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                            |
| ------------ | ---------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                |
| **Auto-Fix** | None                                                                               |
| **Category** | Conventions                                                                        |
| **Same as**  | [`sonarjs/todo-tag`](https://sonarsource.github.io/rspec/#/rspec/S1135/javascript) |

## Examples

### ❌ Incorrect

```js
// TODO: handle the empty cart
```

### ✅ Correct

```js
// SHOP-412 TODO: handle the empty cart
```

## Options

This rule has no options.

## Known False Negatives

- A comment naming a ticket key (`PROJ-123`) on the same line.
- `eslint-disable` and `eslint-enable` directives.
- Words that merely contain `todo`.

## When Not To Use It

Turn it off if `sonarjs/todo-tag` already runs on the same files.
