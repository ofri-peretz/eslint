---
title: prefer-regexp-test
description: 'Prefer RegExp#test() over match, search and exec when only existence is used'
tags: ['quality', 'testing']
category: quality
autofix: true
---

> **Keywords:** prefer regexp test, testing, test quality, ESLint

<!-- @rule-summary -->

Prefer RegExp#test() over match, search and exec when only existence is used.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                      |
| ------------ | ---------------------------- |
| **Severity** | Warning in `recommended`     |
| **Auto-Fix** | Yes                          |
| **Category** | Quality                      |
| **Same as**  | `unicorn/prefer-regexp-test` |

`match`, `search` and `exec` build a result only to be read as a boolean; `test` states the intent and allocates nothing.

## Examples

### ❌ Incorrect

```ts
if (s.match(/a/)) {
}
```

### ✅ Correct

```ts
if (/a/.test(s)) {
}
```

## Options

None.

## What is not reported

- Test() already returns a boolean
- The matches are used
- Search() answers a different question
- A test() call is already right
- Match with no argument
- Match with two arguments
- A spread argument
- The value of a || is used
- Another method
- Optional chaining is left alone

## Known False Negatives

Receivers whose type cannot be read without type information.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
