---
title: no-transposed-assignment-operator
description: Disallow `=+`, `=-` and `=!`, transposed compound operators that assign instead of update.
tags: ['reliability', 'correctness', 'ai-generated-code']
category: quality
autofix: suggestions
---

> **Keywords:** no-transposed-assignment-operator, non-existent operator, =+, =-, transposed operator, ESLint rule, oxlint

<!-- @rule-summary -->

`x =+ 1` looks like `x += 1`, but JavaScript has no `=+`: it parses as `x = +1` and replaces the value instead of updating it. The same holds for `=-` and `=!`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------ |
| **Severity** | High (the value is replaced, not updated)                                                                    |
| **Auto-Fix** | 💡 Suggestions: use the compound operator, or separate `= -`                                                 |
| **Category** | Reliability                                                                                                  |
| **Same as**  | [`sonarjs/non-existent-operator`](https://sonarsource.github.io/rspec/#/rspec/?search=non-existent-operator) |

## Examples

### ❌ Incorrect

```js
total = +price; // total = +price
count = -1; // count = -1
let x = -5;
```

### ✅ Correct

```js
total += price;
count -= 1;
let x = -5;
x = -1; // no spaces at all: a compact style, not reported
```

## What is not reported

- An `=` followed by a space before the unary operator (`x = -1`).
- Code with no whitespace around the `=` at all (`x=-1`), a compact style rather than a typo.
- `typeof`, `void` and other unary operators.

## When Not To Use It

Turn it off if `sonarjs/non-existent-operator` already runs on the same files.
