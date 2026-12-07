---
title: no-combined-case-values
description: Disallow a comma or logical OR in a case test, which matches only one value.
tags: ['reliability', 'correctness', 'ai-generated-code']
category: quality
autofix: false
---

> **Keywords:** no-combined-case-values, switch case, comma operator, logical or in case, ESLint rule, oxlint

<!-- @rule-summary -->

`case 1, 2:` and `case "a" || "b":` read as "either value", but a `case` takes one expression. The comma form evaluates to its last operand and `||` to its first truthy one, so only one value ever matches.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------ |
| **Severity** | High (cases that never match)                                                                                      |
| **Auto-Fix** | None: the right rewrite depends on intent                                                                          |
| **Category** | Reliability                                                                                                        |
| **Same as**  | [`sonarjs/comma-or-logical-or-case`](https://sonarsource.github.io/rspec/#/rspec/?search=comma-or-logical-or-case) |

## Examples

### ❌ Incorrect

```js
switch (status) {
  case 'open' || 'pending': // only matches 'open'
    retry();
}
switch (code) {
  case (401, 403): // only matches 403
    deny();
}
```

### ✅ Correct

```js
switch (status) {
  case 'open':
  case 'pending':
    retry();
}
switch (true) {
  case n > 0 && n < 10: // a condition, by design
    small();
}
```

## What is not reported

- `switch (true)` and `switch (false)`, where each `case` is a condition.
- `??` in a case test (`case y ?? 0:`), which is a default value, not an alternative.

## When Not To Use It

Turn it off if `sonarjs/comma-or-logical-or-case` already runs on the same files.
