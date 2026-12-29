---
title: no-code-after-done
description: 'Disallow code after the done() callback of a test'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no code after done, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow code after the done() callback of a test.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                      |
| ------------ | ---------------------------- |
| **Severity** | Warning in `recommended`     |
| **Auto-Fix** | No                           |
| **Category** | Quality                      |
| **Same as**  | `sonarjs/no-code-after-done` |

Code after `done()` runs after the runner has moved on, so its failures land on another test or nowhere.

## Examples

### ❌ Incorrect

```ts
it('a', (done) => {
  done();
  expect(x).to.equal(1);
});
```

### ✅ Correct

```ts
it('a', (done) => {
  f();
  done();
});
```

## Options

None.

## What is not reported

- Done() as the last statement ends the test
- A return right after done() ends the branch
- Done passed as a value
- Done() in a nested callback ends it
- Return done() skips the rest
- Done() at the end of a branch
- A switch case ending in break
- A done that is not a test callback
- Done() in a loop body with nothing after it
- A declaration without a value runs nothing

## Known False Negatives

No control flow analysis: a `done()` reached through several branches is not followed.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
