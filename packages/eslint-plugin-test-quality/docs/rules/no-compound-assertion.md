---
title: no-compound-assertion
description: 'Disallow asserting several conditions in one boolean assertion'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no compound assertion, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow asserting several conditions in one boolean assertion.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                        |
| ------------ | ------------------------------ |
| **Severity** | Not in `recommended`           |
| **Auto-Fix** | No                             |
| **Category** | Quality                        |
| **Same as**  | `sonarjs/composite-assertions` |

`expect(a && b).to.be.true` hides which condition failed.

## Examples

### ❌ Incorrect

```ts
import assert from 'node:assert';
assert.ok(a > 0 && b > 0);
```

### ✅ Correct

```ts
import { expect, assert } from 'chai';
assert.ok(a);
assert.ok(b);
```

## Options

None.

## What is not reported

- Two separate assertions name what failed
- A disjunction cannot be split
- A comparison is a single claim
- A guard chain is one claim
- A this guard chain is one claim
- A type predicate guard is one claim
- An Array.isArray guard is one claim
- An instanceof guard is one claim
- An in guard is one claim
- A null check guard is one claim

## Known False Negatives

Conditions stored in a variable before they are asserted.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
