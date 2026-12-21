---
title: elseif-without-else
description: 'End every if / else if chain with an else.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** elseif-without-else, ESLint rule, oxlint

<!-- @rule-summary -->

End every if / else if chain with an else.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                          |
| **Auto-Fix** | None                                                                                         |
| **Category** | Conventions                                                                                  |
| **Same as**  | [`sonarjs/elseif-without-else`](https://sonarsource.github.io/rspec/#/rspec/S126/javascript) |

## Examples

### ❌ Incorrect

```js
if (a) {
  f();
} else if (b) {
  g();
}
```

### ✅ Correct

```js
if (a) {
  f();
} else if (b) {
  g();
} else {
  h(); // or a comment saying nothing is needed
}
```

## Options

This rule has no options. A lone `if` and `if / else` are fine; only an `else if` with no final `else` is reported.

## Known False Negatives

- `else { if (…) {} }` is a nested if, not an else-if chain.

## When Not To Use It

Turn it off if exhaustiveness is checked another way (a discriminated union and `switch-exhaustiveness-check`).
