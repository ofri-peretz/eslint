---
title: no-async-test-with-done
description: 'Disallow mixing async functions and done callbacks in tests'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no async test with done, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow mixing async functions and done callbacks in tests.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                             |
| ------------ | ----------------------------------- |
| **Severity** | Not in `recommended`                |
| **Auto-Fix** | No                                  |
| **Category** | Quality                             |
| **Same as**  | `sonarjs/no-mixed-completion-style` |

A test that is both `async` and takes `done` has two ways to finish; runners reject or mis-time it.

## Examples

### ❌ Incorrect

```ts
it('a', async (done) => {
  await f();
  done();
});
```

### ✅ Correct

```ts
it('a', (done) => {
  f(done);
});
```

## Options

None.

## What is not reported

- A done callback on a synchronous test is one signal
- An async test with no parameter is one signal
- Vitest passes a context object instead
- An unknown modifier is not a test declaration
- A skip-if is not judged
- A table row is not done

## Known False Negatives

Callbacks passed by name from another module.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
