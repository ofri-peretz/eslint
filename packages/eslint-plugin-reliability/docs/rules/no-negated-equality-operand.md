---
title: no-negated-equality-operand
description: Disallow `!a === b`, which compares the negated `a` instead of negating the comparison.
tags: ['reliability', 'operators', 'logic']
category: quality
autofix: false
---

> **Keywords:** no-negated-equality-operand, negation, precedence, not equal, equality check, ESLint rule, oxlint

<!-- @rule-summary -->

`!` binds tighter than `===`, so `!a === b` compares the boolean `!a` with `b`. It reads like "a is not b" and is almost always a typo for `a !== b`. The rule reports an equality comparison whose left side starts with a bare `!` and suggests dropping it and flipping the operator.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | High                                                                                                                                                   |
| **Auto-Fix** | Suggestion                                                                                                                                             |
| **Category** | Reliability                                                                                                                                            |
| **Same as**  | [`unicorn/no-negation-in-equality-check`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-negation-in-equality-check.md) |

## Examples

### ❌ Incorrect

```js
if (!user.role === 'admin') deny();
if (!a == b) {
}
```

### ✅ Correct

```js
if (user.role !== 'admin') deny();
if (!(a === b)) {
}
if (!!a === b) {
}
if (!a === b) {
}
```

## What is not reported

- `!!a === b`: a double negation is a deliberate boolean cast.
- `(!a) === b`: the parentheses say the boolean is meant.
- `a === !b`: the negation is on the right side.
- Relational operators such as `!a < b`.

## Options

This rule has no options.

## Known False Negatives

- A negation hidden behind a variable (`const n = !a; n === b`) is not followed.

## When Not To Use It

Turn it off if `unicorn/no-negation-in-equality-check` already runs on the same files.
