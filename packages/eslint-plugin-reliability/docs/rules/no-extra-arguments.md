---
title: no-extra-arguments
description: Disallow passing more arguments than a local function declares.
tags: ['reliability', 'logic']
category: quality
autofix: false
---

> **Keywords:** no-extra-arguments, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

JavaScript ignores arguments past the last parameter, so `add(1, 2, 3)` against `function add(a, b)` drops the `3` without a sound. The rule reports a call to a local function with more arguments than parameters, on the first extra argument.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                      |
| **Auto-Fix** | No                                                                                          |
| **Category** | Reliability                                                                                 |
| **Same as**  | [`sonarjs/no-extra-arguments`](https://sonarsource.github.io/rspec/#/rspec/S930/javascript) |

## Examples

### ❌ Incorrect

```js
function add(a, b) {
  return a + b;
}
add(1, 2, 3);
```

### ✅ Correct

```js
function add(a, b, c = 0) {
  return a + b + c;
}
add(1, 2, 3);
```

## What is not reported

- Functions with a rest parameter, or that read `arguments` (an arrow has none of its own).
- Empty functions with no parameters, a deliberate stub such as `const DEBUG = () => {}`.
- Calls with a spread argument, whose count is unknown, and optional calls.
- `let` bindings and functions that are reassigned.

## Options

This rule has no options.

## Known False Negatives

- Only functions declared in the same file are followed: an imported function is not read.
- A `declare function` has no body and is skipped.

## When Not To Use It

Turn it off if `sonarjs/no-extra-arguments` already runs on the same files.
