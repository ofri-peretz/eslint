---
title: no-useless-length-check
description: Disallow an array length check before some(), every() or for…of, which already handle an empty array.
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-useless-length-check, ESLint rule, oxlint

<!-- @rule-summary -->

`a.length > 0 && a.some(fn)`, `a.length === 0 || a.every(fn)` and `if (a.length > 0) for (const x of a) {}` repeat what `some`, `every` and `for…of` do on an empty array. Only provable arrays and function-expression callbacks are checked.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                                                        |
| **Auto-Fix** | None                                                                                                                                       |
| **Category** | Maintainability                                                                                                                            |
| **Same as**  | [`unicorn/no-useless-length-check`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-length-check.md) |

## Examples

### ❌ Incorrect

```js
const items = [1, 2];
const any = items.length > 0 && items.some((x) => x > 1);
const all = items.length === 0 || items.every((x) => x > 1);
if (items.length > 0) {
  for (const x of items) use(x);
}
```

### ✅ Correct

```js
const any = items.some((x) => x > 1);
const all = items.every((x) => x > 1);
for (const x of items) use(x);
```

## Options

This rule has no options.

## What is not reported

- Variables that are not provably arrays: strings, typed arrays and user classes also have `length`.
- Callbacks that are not function expressions: `[].some(undefined)` throws where the guard skipped it.
- Checks that are real conditions: `a.length > 0 && a.every(fn)` and `a.length === 0 || a.some(fn)`.
- `if` statements with an `else` branch or more than one statement.

## Known False Negatives

- Trailing checks (`a.some(fn) && a.length > 0`) are not reported.
- Arrays reached through a member (`o.items.length > 0 && ...`) or a parameter without an array type are not reported.
- `let` array variables without an array type annotation are not reported.

## When Not To Use It

Turn it off if the length guard documents intent or avoids a callback on purpose.
