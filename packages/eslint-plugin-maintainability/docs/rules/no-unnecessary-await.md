---
title: no-unnecessary-await
description: Disallow awaiting values that can never be a promise.
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-unnecessary-await, ESLint rule, oxlint

<!-- @rule-summary -->

`await` on a literal, an array, an arithmetic result or a function only adds a microtask hop. Report-only: the rule never rewrites the code.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                                                  |
| **Auto-Fix** | None                                                                                                                                 |
| **Category** | Maintainability                                                                                                                      |
| **Same as**  | [`unicorn/no-unnecessary-await`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-await.md) |

## Examples

### ❌ Incorrect

```js
async function load() {
  await 1;
  await [a, b];
}
```

### ✅ Correct

```js
async function load() {
  await fetchUser();
}
```

## Options

This rule has no options.

## What is not reported

- Awaits of identifiers, calls, member reads and `new` expressions: these may be promises.
- A sequence whose last operand may be a promise, such as `await (log(), p)`.

## Known False Negatives

- `await undefined` is not reported: `undefined` is an identifier, not a literal.
- An `await` of a variable that holds a plain value is not reported; the rule does not use type information.

## When Not To Use It

Turn it off in code that relies on the extra microtask tick to order work against other promises. Unicorn's `no-unnecessary-await` is the type-free equivalent; it additionally offers a fix that this rule does not.
