---
title: no-bare-assert-call
description: 'Require assert.ok() instead of calling node:assert directly'
tags: ['quality', 'testing']
category: quality
autofix: true
---

> **Keywords:** no bare assert call, testing, test quality, ESLint

<!-- @rule-summary -->

Require assert.ok() instead of calling node:assert directly.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                     |
| ------------ | --------------------------- |
| **Severity** | Warning in `recommended`    |
| **Auto-Fix** | Yes                         |
| **Category** | Quality                     |
| **Same as**  | `unicorn/consistent-assert` |

`assert(x)` and `assert.ok(x)` do the same thing; the explicit name says what is checked.

## Examples

### ❌ Incorrect

```ts
import assert from 'node:assert';
assert(value);
```

### ✅ Correct

```ts
import assert from 'node:assert';
assert.ok(value);
```

## Options

None.

## What is not reported

- Assert.ok names the check
- A local function called assert is user code
- A named import that is not assert is left alone
- A type only import is not callable
- Assert from another module
- A named function import
- A global assert
- A namespace import

## Known False Negatives

An assert function passed around as a value.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
