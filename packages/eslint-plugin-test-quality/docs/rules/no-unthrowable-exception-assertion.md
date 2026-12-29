---
title: no-unthrowable-exception-assertion
description: 'Disallow synchronous exception assertions that cannot see the exception'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no unthrowable exception assertion, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow synchronous exception assertions that cannot see the exception.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                                    |
| ------------ | ------------------------------------------ |
| **Severity** | Warning in `recommended`                   |
| **Auto-Fix** | Suggestion                                 |
| **Category** | Quality                                    |
| **Same as**  | `sonarjs/synchronous-exception-assertions` |

A synchronous throw assertion around an async function, or around a value instead of a function, cannot see the exception.

## Examples

### ❌ Incorrect

```ts
import { expect, it, describe, test } from '@jest/globals';
declare function f(): number;
expect(f()).toThrow();
```

### ✅ Correct

```ts
import { expect, it, describe, test } from '@jest/globals';
expect(() => f()).toThrow();
```

## Options

None.

## What is not reported

- A callback is what toThrow needs
- A function value is callable
- Rejects is the async form
- Any is unknown
- Expect of another module
- The global expect
- A resolved value
- No type information
- A union with a function
- A local expect

## Known False Negatives

Functions imported from another module.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
