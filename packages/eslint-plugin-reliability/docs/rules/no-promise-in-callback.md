---
title: no-promise-in-callback
description: Disallow starting a promise chain inside a Node-style `(err, data)` callback, where nothing waits for it.
tags: ['reliability', 'promises']
category: quality
autofix: false
---

> **Keywords:** no-promise-in-callback, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

A promise started inside a Node-style callback (a function whose first parameter is `err` or `error`) is not tied to anything: the caller does not wait for it and its rejection goes unhandled. The rule reports a promise chain (`.then()`, `.catch()`, `.finally()`, or `Promise.all` / `allSettled` / `any` / `race` / `reject` / `resolve`) started inside such a callback, once per chain, unless it is returned.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                                                       |
| **Auto-Fix** | No                                                                                                                                           |
| **Category** | Reliability                                                                                                                                  |
| **Same as**  | [`promise/no-promise-in-callback`](https://github.com/eslint-community/eslint-plugin-promise/blob/main/docs/rules/no-promise-in-callback.md) |

## Examples

### ❌ Incorrect

```js
fs.readFile(path, function (err, data) {
  save(data).then(done);
});
```

### ✅ Correct

```js
fs.readFile(path, function (err, data) {
  return save(data).then(done);
});
p.catch((err) => {
  retry().then(done);
});
const data = await readFile(path);
```

## What is not reported

- A chain that is returned (`return save(data).then(done)`).
- A `.then()` / `.catch()` handler, even with an `err` parameter, since promises inside promises are fine.
- A function whose first parameter is not named `err` or `error`.
- `Promise.withResolvers()`.

## Options

This rule has no options. A chain is reported once, not once per link. The `exemptDeclarations` option is not supported; function declarations count as callbacks.

## Known False Negatives

- Only the names `err` and `error` mark a callback.
- A promise created by a function that returns one (`save(data)` on its own) is not recognised, only chains and `Promise` statics.

## When Not To Use It

Turn it off if `promise/no-promise-in-callback` already runs on the same files.
