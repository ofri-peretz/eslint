---
title: explicit-timer-delay
description: 'Timers state their delay one way.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** explicit-timer-delay, ESLint rule, oxlint

<!-- @rule-summary -->

Timers state their delay one way.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                        |
| ------------ | ------------------------------ |
| **Severity** | Low                            |
| **Auto-Fix** | None                           |
| **Category** | Conventions                    |
| **Same as**  | `unicorn/explicit-timer-delay` |

## Examples

### ❌ Incorrect

```ts
setTimeout(run);
```

### ✅ Correct

```ts
setTimeout(run, 0);
```

## Options

A string option: `'always'` (default) asks for the delay, `'never'` asks to drop a delay of `0`.

## Known False Negatives

- A timer function stored under another name is not tracked.

## When Not To Use It

Turn it off if either form reads well to your team.
