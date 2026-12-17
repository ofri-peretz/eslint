---
title: no-redundant-promise-wrap
description: Disallow returning Promise.resolve or Promise.reject from an async function.
tags: ['maintainability', 'async', 'readability']
category: quality
autofix: false
---

> **Keywords:** no-redundant-promise-wrap, Promise.resolve in async function, Promise.reject return, useless promise wrap, ESLint rule, oxlint

<!-- @rule-summary -->

An async function already wraps whatever it returns in a promise. `return Promise.resolve(x)` is `return x`, and `return Promise.reject(e)` is `throw e`: the caller sees the same rejection either way.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                            |
| **Auto-Fix** | None                                                                                                                                                           |
| **Category** | Maintainability                                                                                                                                                |
| **Same as**  | [`unicorn/no-useless-promise-resolve-reject`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-promise-resolve-reject.md) |

## Examples

### ❌ Incorrect

```js
async function load(id) {
  if (!id) return Promise.reject(new Error('missing id'));
  return Promise.resolve(cache.get(id));
}
```

### ✅ Correct

```js
async function load(id) {
  if (!id) throw new Error('missing id');
  return cache.get(id);
}
```

## Behaviour

The rule also covers handlers passed to `.then(onOk, onErr)` and `.catch(onErr)`, including handlers wrapped in `.bind(...)`: what such a handler returns becomes the next promise's value, so `p.then(() => Promise.resolve(x))` is `p.then(() => x)`. This matches `promise/no-return-wrap`. Earlier versions reported async functions only.

Deliberate difference: `return Promise.reject(e)` inside a local `try` with a `catch` is still not reported, in handlers as well as async functions, because `throw` would change where it lands.

## What is not reported

- A function that is neither `async` nor a `.then`/`.catch` handler: it has to build the promise itself.
- An async generator, whose `return` value is not awaited the same way.
- `return Promise.reject(e)` inside a `try` block that has a `catch`: a `throw` there would be caught locally, so the rewrite is not equivalent.
- `Promise.resolve` used as a value rather than returned (`const p = Promise.resolve(1)`).

## When Not To Use It

Turn it off if `unicorn/no-useless-promise-resolve-reject` already runs on the same files.
