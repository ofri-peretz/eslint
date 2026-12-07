---
title: no-overwritten-increment
description: Disallow `x = x++`, which assigns the old value back and discards the step.
tags: ['reliability', 'correctness', 'ai-generated-code']
category: quality
autofix: suggestions
---

> **Keywords:** no-overwritten-increment, useless increment, i = i++, postfix increment, infinite loop, ESLint rule, oxlint

<!-- @rule-summary -->

`i = i++` assigns the old value back: the postfix operator returns `i` before the step, then the assignment overwrites it. The counter never moves, and a loop that relies on it never ends.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------- |
| **Severity** | High (a counter that never moves)                                                                          |
| **Auto-Fix** | 💡 Suggestion: keep only `i++`                                                                             |
| **Category** | Reliability                                                                                                |
| **Same as**  | [`sonarjs/no-useless-increment`](https://sonarsource.github.io/rspec/#/rspec/?search=no-useless-increment) |

## Examples

### ❌ Incorrect

```js
while (i < n) {
  i = i++; // i never changes
}
this.count = this.count--;
```

### ✅ Correct

```js
while (i < n) {
  i++;
}
i = ++i; // prefix steps first (still better written as i++)
```

## What is not reported

- A prefix increment assigned back (`i = ++i`): the step survives.
- Computed member paths (`a[k] = a[k]++`): the rule does not prove the two keys are equal.
- `return i++` on a local variable. sonarjs reports that too; this rule does not yet.

## When Not To Use It

Turn it off if `sonarjs/no-useless-increment` already runs on the same files.
