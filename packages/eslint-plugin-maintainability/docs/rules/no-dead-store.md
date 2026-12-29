---
title: no-dead-store
description: Disallow assigned values that are never read
tags: ['maintainability', 'unused']
category: quality
autofix: false
---

> **Keywords:** no-dead-store, ESLint rule, oxlint

<!-- @rule-summary -->

A value written to a local variable that no path reads before it is overwritten or the function ends.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                   |
| **Auto-Fix** | None                                                                                                  |
| **Category** | Maintainability                                                                                       |
| **Same as**  | [`sonarjs/no-dead-store`](https://github.com/SonarSource/SonarJS/tree/master/packages/jsts/src/rules) |

## Examples

### ❌ Incorrect

```js
function f() {
  let a = first();
  a = second();
  return a;
}
```

### ✅ Correct

```js
function f() {
  const a = second();
  return a;
}
```

## Options

This rule has no options.

## What is not reported

- Variables shared with a closure and read somewhere.
- Writes a `catch` or `finally` could observe.
- Placeholder initialisers such as `let a = 0`.

## Known False Negatives

- Module-level variables.
- Functions that call `eval`.

## When Not To Use It

Turn it off where the team accepts this pattern on purpose.
