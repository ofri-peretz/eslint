---
title: no-unthrown-error
description: Disallow constructing an error without throwing it.
tags: ['reliability', 'correctness', 'ai-generated-code']
category: quality
autofix: suggestions
---

> **Keywords:** no-unthrown-error, unthrown error, missing throw, new Error, ESLint rule, oxlint

<!-- @rule-summary -->

An error built as a statement, `new Error("bad")` with no `throw`, does nothing: execution carries on past the condition it was meant to stop.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------- |
| **Severity** | High (the failure path is silently skipped)                                                          |
| **Auto-Fix** | 💡 Suggestion: add `throw`                                                                           |
| **Category** | Reliability                                                                                          |
| **Same as**  | [`sonarjs/no-unthrown-error`](https://sonarsource.github.io/rspec/#/rspec/?search=no-unthrown-error) |

## Examples

### ❌ Incorrect

```js
if (!user) {
  new Error('no user'); // built and discarded
}
new ValidationError('bad input');
```

### ✅ Correct

```js
if (!user) {
  throw new Error('no user');
}
const err = new ValidationError('bad input');
callback(new Error('failed'));
```

## What is not reported

- An error that is thrown, returned, assigned or passed on.
- A class whose name does not end in `Error` or `Exception` (`new Worker()`).
- `Error("x")` called without `new`.

## When Not To Use It

Turn it off if `sonarjs/no-unthrown-error` already runs on the same files.
