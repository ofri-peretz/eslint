---
title: no-empty-test-file
description: 'Disallow test files without a test'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no empty test file, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow test files without a test.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                      |
| ------------ | ---------------------------- |
| **Severity** | Not in `recommended`         |
| **Auto-Fix** | No                           |
| **Category** | Quality                      |
| **Same as**  | `sonarjs/no-empty-test-file` |

A test file without tests looks like coverage that is not there.

## Examples

### ❌ Incorrect

```ts
import { sum } from './sum';
```

### ✅ Correct

```ts
it('a', () => {});
```

## Options

None.

## What is not reported

- A test file with a test is fine
- A source file is not a test file
- A parameterized declaration counts
- Deno.test declares tests
- A rule tester run declares tests
- A tagged template table declares tests

## Known False Negatives

A call that looks like a test declaration but declares no test is accepted.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
