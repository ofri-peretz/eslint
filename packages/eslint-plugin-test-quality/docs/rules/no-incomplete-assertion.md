---
title: no-incomplete-assertion
description: 'Disallow assertions that are never completed'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no incomplete assertion, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow assertions that are never completed.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                            |
| ------------ | ---------------------------------- |
| **Severity** | Warning in `recommended`           |
| **Auto-Fix** | No                                 |
| **Category** | Quality                            |
| **Same as**  | `sonarjs/no-incomplete-assertions` |

`expect(x)` without a matcher, or a matcher that is never called, checks nothing.

## Examples

### ❌ Incorrect

```ts
import { expect, it, describe, test } from '@jest/globals';
expect(x);
```

### ✅ Correct

```ts
import { expect, it, describe, test } from '@jest/globals';
expect(x).toBe(1);
```

## Options

None.

## What is not reported

- A called matcher completes the assertion
- A chai property assertion is complete
- Expect with a number declares a plan
- A member of an unrelated object
- A static expect call
- A computed matcher
- A bare name
- A computed matcher
- Poll and element

## Known False Negatives

Assertions stored in a variable.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
