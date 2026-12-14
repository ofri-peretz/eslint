---
title: prefer-while
description: 'Prefer `while` over a `for` loop that has only a test.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-while, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `while` over a `for` loop that has only a test.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                |
| ------------ | -------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                            |
| **Auto-Fix** | ✅ Fixable (not when a comment sits in the loop header)                                |
| **Category** | Modernization                                                                          |
| **Same as**  | [`sonarjs/prefer-while`](https://sonarsource.github.io/rspec/#/rspec/S1264/javascript) |

## Examples

### ❌ Incorrect

```js
for (; running;) {
  step();
}
```

### ✅ Correct

```js
while (running) {
  step();
}
```

## Options

This rule has no options.

## Known False Negatives

- Loops with an initialiser or an update.
- `for (;;)`, which has no test.

## When Not To Use It

Turn it off if `sonarjs/prefer-while` already runs on the same files.
