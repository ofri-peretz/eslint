---
title: max-switch-cases
description: Limit the number of non-empty cases in a switch.
tags: ['maintainability', 'readability']
category: quality
autofix: false
---

> **Keywords:** max-switch-cases, ESLint rule, oxlint

<!-- @rule-summary -->

A switch with dozens of branches is a lookup table in disguise.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                 |
| ------------ | --------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                     |
| **Auto-Fix** | None                                                                                    |
| **Category** | Maintainability                                                                         |
| **Same as**  | [`sonarjs/max-switch-cases`](https://sonarsource.github.io/rspec/#/rspec/?search=S1479) |

## Examples

### ❌ Incorrect

```js
// 31 cases, each with a body
switch (k) {
  case 1:
    a();
    break; /* ... */
}
```

### ✅ Correct

```js
const handlers = { 1: a /* ... */ };
handlers[k]();
```

## Options

`max` (integer, default `30`): the most non-empty `case` clauses allowed in one `switch`.

## Known False Negatives

Option `max` (default 30). Empty fall-through cases and `default` are not counted.

## When Not To Use It

Turn it off if `sonarjs/max-switch-cases` already runs on the same files.
