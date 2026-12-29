---
title: no-async-suite-callback
description: 'Disallow async suite callbacks'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no async suite callback, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow async suite callbacks.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                              |
| ------------ | ------------------------------------ |
| **Severity** | Warning in `recommended`             |
| **Auto-Fix** | Suggestion                           |
| **Category** | Quality                              |
| **Same as**  | `sonarjs/synchronous-suite-callback` |

Runners do not await a suite callback, so tests declared after an `await` are never registered.

## Examples

### ❌ Incorrect

```ts
describe('s', async () => {
  it('a', () => {});
});
```

### ✅ Correct

```ts
describe('s', () => {
  it('a', async () => {
    await f();
  });
});
```

## Options

None.

## What is not reported

- A synchronous suite registers every test
- Vitest awaits the suite
- A helper that declares nothing after its await
- A helper called inside a test is not the suite
- A skipped suite is not run
- Describe.skip is not run
- A suite without a callback
- An imported callback is unknown
- A non call expression statement
- A synchronous helper

## Known False Negatives

Helpers imported from another module.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
