---
title: prefer-await
description: 'Prefer `await` over `.then()`, `.catch()` and `.finally()` chains.'
tags: ['modernization']
category: modernization
autofix: false
---

> **Keywords:** prefer-await, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `await` over `.then()`, `.catch()` and `.finally()` chains.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                          |
| **Auto-Fix** | Report only                                                                                                          |
| **Category** | Modernization                                                                                                        |
| **Same as**  | [`unicorn/prefer-await`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-await.md) |

## Rule Details

Report every call to `.then()`, `.catch()` and `.finally()`, including each link of a chain. A chain explicitly discarded with `void`, and receivers that types prove are not thenable, are left alone. Report only: the correct rewrite depends on the enclosing function. It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```js
function load() {
  return fetch(url).then((res) => res.json());
}
```

### ✅ Correct

```js
async function load() {
  const res = await fetch(url);
  return res.json();
}
```

## Options

This rule has no options.

## When Not To Use It

Keep chains in code that must run on a non-async runtime, in expression positions that cannot be async, or for fire-and-forget calls written with `void`.

## Known False Negatives

- Untyped receivers are assumed to be promises when they have `.then(...)`.
- `Promise.all([...]).then(...)` is reported like any other chain.
- `promise/prefer-await-to-then` in the reliability plugin covers the same ground; use one of them.
