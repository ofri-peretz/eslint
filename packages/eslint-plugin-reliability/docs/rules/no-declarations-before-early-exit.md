---
title: no-declarations-before-early-exit
description: Disallow declarations before an early exit that only code after it uses
tags: ['reliability']
category: quality
autofix: false
---

> **Keywords:** no-declarations-before-early-exit, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

The declaration runs, and reads as needed, even on the path that leaves early.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                                                                         |
| **Auto-Fix** | No                                                                                                                                                             |
| **Category** | Reliability                                                                                                                                                    |
| **Same as**  | [`unicorn/no-declarations-before-early-exit`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-declarations-before-early-exit.md) |

## Examples

### ❌ Incorrect

```js
function read(skip) {
  const result = compute();
  if (skip) return;
  return result;
}
```

### ✅ Correct

```js
function read(skip) {
  if (skip) return;
  const result = compute();
  return result;
}
```

## What is not reported

- React hooks, `await`/`yield` initializers, and any move that could change behaviour.

## Options

This rule has no options.

## Known False Negatives

- Destructuring declarations, `switch` case bodies, and `process.exit()` as an exit.

## When Not To Use It

Turn it off if `unicorn/no-declarations-before-early-exit` already runs on the same files.
