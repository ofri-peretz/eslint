---
title: dom-node-dataset
description: 'data-* attributes are accessed one way.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** dom-node-dataset, ESLint rule, oxlint

<!-- @rule-summary -->

data-* attributes are accessed one way.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                    |
| ------------ | -------------------------- |
| **Severity** | Low                        |
| **Auto-Fix** | None                       |
| **Category** | Conventions                |
| **Same as**  | `unicorn/dom-node-dataset` |

## Examples

### ❌ Incorrect

```ts
element.getAttribute('data-user-id');
```

### ✅ Correct

```ts
element.dataset.userId;
```

## Options

`preferAttributes` (boolean, default `false`) asks for the attribute methods instead of `dataset`.

## Known False Negatives

- An attribute name held in a variable is not checked.
- An awaited call such as a browser-automation locator is left alone.

## When Not To Use It

Turn it off in code that targets elements without `dataset`.
