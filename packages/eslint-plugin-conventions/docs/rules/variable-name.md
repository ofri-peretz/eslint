---
title: variable-name
description: 'Enforce a naming format on local variables and parameters (letters, digits and `$` by default).'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** variable-name, ESLint rule, oxlint

<!-- @rule-summary -->

Enforce a naming format on local variables and parameters (letters, digits and `$` by default).
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                                |
| ------------ | -------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                    |
| **Auto-Fix** | None                                                                                   |
| **Category** | Conventions                                                                            |
| **Same as**  | [`sonarjs/variable-name`](https://sonarsource.github.io/rspec/#/rspec/S117/javascript) |

## Examples

### ❌ Incorrect

```js
function f(my_param) {
  const local_value = my_param;
  return local_value;
}
```

### ✅ Correct

```js
function f(myParam) {
  const localValue = myParam;
  return localValue;
}
```

## Options

`format` (string, default `^[_$A-Za-z][$A-Za-z0-9]*$`) is the regular expression a local variable or parameter name must match. Module-level declarations are left to `id-match`.

## Known False Negatives

- Top-level declarations: use `id-match`.
- Names introduced by destructuring in `catch` clauses.

## When Not To Use It

Turn it off if `id-match` already runs on the same files with a stricter format.
