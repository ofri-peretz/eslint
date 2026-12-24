---
title: prefer-await-to-callbacks
description: Prefer `async`/`await` over Node-style `(err, data)` callbacks.
tags: ['reliability', 'promises']
category: quality
autofix: false
---

> **Keywords:** prefer-await-to-callbacks, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

Node-style callbacks split error handling from the code that caused it and nest with every step; `async`/`await` keeps both in one flow. The rule reports a function whose last parameter is named `callback` or `cb`, a call to a function named `callback` or `cb`, and a function passed as the last argument whose first parameter is `err` or `error`. It is off in the recommended config.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                |
| **Auto-Fix** | No                                                                                                                                                 |
| **Category** | Reliability                                                                                                                                        |
| **Same as**  | [`promise/prefer-await-to-callbacks`](https://github.com/eslint-community/eslint-plugin-promise/blob/main/docs/rules/prefer-await-to-callbacks.md) |

## Examples

### ❌ Incorrect

```js
function load(id, callback) {}
fs.readFile(path, (err, data) => {});
callback(null, result);
```

### ✅ Correct

```js
async function load(id) {}
const data = await readFile(path);
emitter.on('error', (err) => log(err));
errors.filter((err) => err.fatal);
p.catch((err) => log(err));
```

## What is not reported

- Event listeners: `.on(...)` and `.once(...)`.
- Array iteration helpers: `.map`, `.every`, `.forEach`, `.some`, `.find`, `.filter` with one argument (two for `lodash`, `underscore` or `_`), and the bare functions of those names with two arguments.
- Promise handlers: `.then()`, `.catch()`, `.finally()`.
- A call that is already inside an `await` or `yield`.
- A last argument that is not an inline function, or whose first parameter is not `err` or `error`.

## Options

| Option          | Type       | Default             | Description                                                                                   |
| --------------- | ---------- | ------------------- | --------------------------------------------------------------------------------------------- |
| `callbackNames` | `string[]` | `["callback","cb"]` | Names of a Node-style callback, matched exactly. Replaces the default.                        |
| `errorNames`    | `string[]` | `["err","error"]`   | Names of the first parameter of a Node-style callback, matched exactly. Replaces the default. |

Promise handlers (`.then()`, `.catch()`, `.finally()`) are never reported; the upstream rule reports `p.catch((err) => ...)` outside an `await`.

## Known False Negatives

- Only the names `callback`, `cb`, `err` and `error` are recognised unless the options list others.

## When Not To Use It

This rule is off by default. Leave it off when you maintain callback-style APIs.
