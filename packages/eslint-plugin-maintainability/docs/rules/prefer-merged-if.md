---
title: prefer-merged-if
description: Prefer one if with && over an if whose only statement is another if, neither with an else.
tags: ['maintainability', 'readability', 'complexity']
category: quality
autofix: false
---

> **Keywords:** prefer-merged-if, collapsible if, nested if, merge if conditions, ESLint rule, oxlint

<!-- @rule-summary -->

`if (a) { if (b) { go(); } }` is `if (a && b) { go(); }` with one level of nesting fewer. When neither `if` has an `else`, the outer one exists only to hold the inner one.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                  |
| **Auto-Fix** | None                                                                                                 |
| **Category** | Maintainability                                                                                      |
| **Same as**  | [`sonarjs/no-collapsible-if`](https://sonarsource.github.io/rspec/#/rspec/?search=no-collapsible-if) |

## Examples

### ❌ Incorrect

```js
if (user) {
  if (user.isAdmin) {
    grant();
  }
}
```

### ✅ Correct

```js
if (user && user.isAdmin) {
  grant();
}
```

## What is not reported

- Either `if` has an `else`: merging would change which branch runs.
- The outer block holds anything besides the inner `if`.
- An `if` inside an `else` block; [`no-lonely-if`](./no-lonely-if.md) covers that shape.

## When Not To Use It

Turn it off if `sonarjs/no-collapsible-if` already runs on the same files.
