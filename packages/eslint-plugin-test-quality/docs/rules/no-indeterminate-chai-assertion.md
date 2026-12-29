---
title: no-indeterminate-chai-assertion
description: 'Disallow chai assertions that can succeed for more than one reason'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no indeterminate chai assertion, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow chai assertions that can succeed for more than one reason.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                              |
| ------------ | ------------------------------------ |
| **Severity** | Warning in `recommended`             |
| **Auto-Fix** | No                                   |
| **Category** | Quality                              |
| **Same as**  | `sonarjs/chai-determinate-assertion` |

A negated or compound chai assertion such as `.not.include()` with several conditions can pass for a reason other than the one the test meant.

## Examples

### ❌ Incorrect

```ts
import { expect, assert } from 'chai';
expect(f).to.not.throw(TypeError);
```

### ✅ Correct

```ts
import { expect, assert } from 'chai';
expect(x).to.equal(1);
```

## Options

None.

## What is not reported

- Asserting one exact outcome is determinate
- A named error is determinate
- A negated bare throw is determinate
- A negation on unrelated code

## Known False Negatives

Assertions built through custom chai plugins.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
