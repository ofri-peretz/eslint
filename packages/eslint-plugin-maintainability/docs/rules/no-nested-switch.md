---
title: no-nested-switch
description: Disallow a switch inside another switch.
tags: ['maintainability', 'readability']
category: quality
autofix: false
---

> **Keywords:** no-nested-switch, ESLint rule, oxlint

<!-- @rule-summary -->

Nested switches multiply the paths a reader has to hold. Extract the inner one.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                 |
| ------------ | --------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                     |
| **Auto-Fix** | None                                                                                    |
| **Category** | Maintainability                                                                         |
| **Same as**  | [`sonarjs/no-nested-switch`](https://sonarsource.github.io/rspec/#/rspec/?search=S1821) |

## Examples

### ❌ Incorrect

```js
switch (a) {
  case 1:
    switch (b) {
      case 1:
        x();
    }
}
```

### ✅ Correct

```js
switch (a) {
  case 1:
    inner(b);
}
```

## Options

This rule has no options.

## Known False Negatives

A switch inside a function inside a switch is still reported.

## When Not To Use It

Turn it off if `sonarjs/no-nested-switch` already runs on the same files.
