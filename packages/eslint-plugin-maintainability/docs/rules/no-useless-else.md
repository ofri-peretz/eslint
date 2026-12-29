---
title: no-useless-else
description: Disallow `else` after a branch that always exits
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-useless-else, ESLint rule, oxlint

<!-- @rule-summary -->

An `else` after a branch that always leaves only adds nesting.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                        |
| **Auto-Fix** | None                                                                                                                       |
| **Category** | Maintainability                                                                                                            |
| **Same as**  | [`unicorn/no-useless-else`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-else.md) |

## Examples

### ❌ Incorrect

```js
function f(x) {
  if (x) {
    return 1;
  } else {
    run();
  }
}
```

### ✅ Correct

```js
function f(x) {
  if (x) {
    return 1;
  }
  run();
}
```

## Options

This rule has no options.

## What is not reported

- An `if` that is itself unreachable.

## Known False Negatives

- Branches that exit through a never-returning function other than `process.exit`.

## When Not To Use It

Turn it off where the team accepts this pattern on purpose.
