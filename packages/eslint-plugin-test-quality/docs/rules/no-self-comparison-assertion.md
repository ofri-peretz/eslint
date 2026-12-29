---
title: no-self-comparison-assertion
description: 'Disallow assertions whose arguments repeat each other'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no self comparison assertion, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow assertions whose arguments repeat each other.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                           |
| ------------ | --------------------------------- |
| **Severity** | Warning in `recommended`          |
| **Auto-Fix** | No                                |
| **Category** | Quality                           |
| **Same as**  | `sonarjs/no-same-argument-assert` |

Comparing an expression with itself always passes, or hides a typo.

## Examples

### ❌ Incorrect

```ts
import { expect, assert } from 'chai';
assert.equal(a.id, a.id);
```

### ✅ Correct

```ts
import { expect, assert } from 'chai';
assert.equal(a.id, b.id);
```

## Options

None.

## What is not reported

- Actual and expected differ
- Two equal literals are a placeholder, not this defect
- No chai import
- A call on a computed base
- Another function
- Another function in a chai file
- A computed base in a chai file

## Known False Negatives

Equal values written differently.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
