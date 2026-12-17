---
title: no-new-promise
description: Disallow creating a promise with `new Promise()` outside of utility code that wraps a callback API.
tags: ['reliability', 'promises']
category: quality
autofix: false
---

> **Keywords:** no-new-promise, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`new Promise(executor)` wraps a callback API by hand, and every hand-written executor is a place to forget a `reject`, settle twice or throw after settling. Prefer `async` functions, `Promise.resolve()` / `Promise.reject()` and `util.promisify()`, and keep a bare `new Promise()` in one small wrapper. The rule reports every `new Promise(...)`. It is not in the recommended preset: turn it on for application code, off for the wrapper.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                                |
| **Auto-Fix** | No                                                                                                                 |
| **Category** | Reliability                                                                                                        |
| **Same as**  | [`promise/avoid-new`](https://github.com/eslint-community/eslint-plugin-promise/blob/main/docs/rules/avoid-new.md) |

## Examples

### ❌ Incorrect

```js
const wait = new Promise((resolve) => setTimeout(resolve, 100));
return new Promise((resolve, reject) => {
  fs.readFile(path, (err, data) => (err ? reject(err) : resolve(data)));
});
```

### ✅ Correct

```js
const wait = util.promisify(setTimeout)(100);
const data = await fs.promises.readFile(path);
return Promise.resolve(value);
```

## What is not reported

- `Promise.resolve()`, `Promise.reject()`, `Promise.all()` and the other statics.
- A constructor that is not the global `Promise`: `new Horse()`, `new ns.Promise()`.

## Options

This rule has no options.

## Known False Negatives

- A promise built without the constructor syntax, such as `Reflect.construct(Promise, [executor])`, is not reported.

## When Not To Use It

Turn it off in the file that is the callback-to-promise wrapper, and wherever no `util.promisify` or native promise API exists for the call you wrap. The rule is off in the recommended preset.
