---
title: prefer-boolean-return
description: 'Prefer returning a boolean expression directly over an `if` statement that returns `true` and `false`.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-boolean-return, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer returning a boolean expression directly over an `if` statement that returns `true` and `false`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                                            |
| **Auto-Fix** | ✅ Fixable when no comment would be lost and `Boolean` is not shadowed                                                                 |
| **Category** | Modernization                                                                                                                          |
| **Same as**  | [`unicorn/prefer-boolean-return`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-boolean-return.md) |

## Rule Details

Prefer `return test;` over `if (test) return true; return false;` and over `if (test) { return true; } else { return false; }`. A test that may not be a boolean is wrapped in `Boolean(…)`. It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```js
function isAdult(age) {
  if (age >= 18) {
    return true;
  }
  return false;
}
```

### ✅ Correct

```js
function isAdult(age) {
  return age >= 18;
}
```

## Options

This rule has no options.

## When Not To Use It

Turn it off if you prefer explicit `true`/`false` returns for readability.

## Known False Negatives

- `return cond ? true : false;` (a different rule family).
- `if (a) return true; if (b) return true; return false;` is left alone: combine the tests with `||` yourself.
