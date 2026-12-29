---
title: no-unexplained-test-skip
description: 'Disallow skipping tests without an explanation'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no unexplained test skip, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow skipping tests without an explanation.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                    |
| ------------ | -------------------------- |
| **Severity** | Warning in `recommended`   |
| **Auto-Fix** | No                         |
| **Category** | Quality                    |
| **Same as**  | `sonarjs/no-skipped-tests` |

A skip with no reason is never picked up again.

## Examples

### ❌ Incorrect

```ts
import { expect, it, describe, test } from '@jest/globals';
it.skip('a', () => {});
```

### ✅ Correct

```ts
import { expect, it, describe, test } from '@jest/globals';
// Flaky until the clock is faked
it.skip('a', () => {});
```

## Options

None.

## What is not reported

- A comment next to the skip explains it
- A conditional playwright skip carries its reason
- A running test is not skipped

## Known False Negatives

Skips applied through a variable.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
