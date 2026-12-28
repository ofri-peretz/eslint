---
title: prefer-continue
description: 'Prefer an early `continue` over ending a loop body with a large `if` statement.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-continue, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer an early `continue` over ending a loop body with a large `if` statement.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                                |
| **Auto-Fix** | ✅ Fixable for a block that is formatted over several lines and declares nothing that would change scope                   |
| **Category** | Modernization                                                                                                              |
| **Same as**  | [`unicorn/prefer-continue`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-continue.md) |

## Rule Details

Report loop bodies whose last statement is an `if` without `else` whose body has more than `maximumStatements` statements (default 1) and does not end by leaving the iteration. It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```js
for (const x of xs) {
  if (x.ok) {
    prepare(x);
    run(x);
  }
}
```

### ✅ Correct

```js
for (const x of xs) {
  if (!x.ok) continue;
  prepare(x);
  run(x);
}
```

## Options

### `maximumStatements`

The largest number of statements in the trailing `if` that is still allowed. Default: `1`.

```json
{ "modernization/prefer-continue": ["warn", { "maximumStatements": 2 }] }
```

### `checkShortBodies`

Also report an early `continue` guard followed by at most `maximumStatements` statements. Default: `false`.

## When Not To Use It

Keep the nested form when the loop body is short or you prefer a single exit point.

## Known False Negatives

- Loop bodies whose big `if` is not the last statement.
- `if`/`else` pairs: the rule only looks at a lone trailing `if`.
