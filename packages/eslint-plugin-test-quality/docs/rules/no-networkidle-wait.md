---
title: no-networkidle-wait
description: 'Disallow networkidle waits in Playwright tests'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no networkidle wait, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow networkidle waits in Playwright tests.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                       |
| ------------ | ----------------------------- |
| **Severity** | Not in `recommended`          |
| **Auto-Fix** | No                            |
| **Category** | Quality                       |
| **Same as**  | `sonarjs/no-networkidle-wait` |

`networkidle` waits for silence, not for the page to be ready, and is a common source of flakiness.

## Examples

### ❌ Incorrect

```ts
import { test, expect } from '@playwright/test';
await page.waitForLoadState('networkidle');
```

### ✅ Correct

```ts
import { test, expect } from '@playwright/test';
await page.waitForLoadState('load');
```

## Options

None.

## What is not reported

- Waiting for load is a defined event
- Goto without waitUntil is fine
- No state given
- An unknown receiver
- A spread of options
- Options that are not an object
- A method without options
- A plain call and a literal receiver
- A literal receiver without playwright

## Known False Negatives

A load state stored in a variable.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
