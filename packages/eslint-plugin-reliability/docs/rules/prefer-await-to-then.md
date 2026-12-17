---
title: prefer-await-to-then
description: Prefer `await` to `.then()`, `.catch()` and `.finally()` inside functions.
tags: ['reliability', 'promises']
category: quality
autofix: false
---

> **Keywords:** prefer-await-to-then, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`.then()` / `.catch()` / `.finally()` chains split a function's control flow across callbacks; `await` with `try`/`catch` reads top to bottom. The rule reports a `.then()`, `.catch()` or `.finally()` call inside a function. It is off in the recommended config.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                      |
| **Auto-Fix** | No                                                                                                                                       |
| **Category** | Reliability                                                                                                                              |
| **Same as**  | [`promise/prefer-await-to-then`](https://github.com/eslint-community/eslint-plugin-promise/blob/main/docs/rules/prefer-await-to-then.md) |

## Examples

### ❌ Incorrect

```js
function load() {
  return fetchUser().then((user) => user.name);
}
```

### ✅ Correct

```js
async function load() {
  const user = await fetchUser();
  return user.name;
}
fetchUser().then(render);
```

## What is not reported

- A call at module top level, outside any function.
- A call under an `await` or `yield` (`await p.then(f)`).
- A call anywhere inside a class constructor, which cannot be async.
- A Cypress chain that starts at `cy` (`cy.get('a').then(f)`).
- A method that is not `then`, `catch` or `finally`.

## Options

This rule has no options. Top level means outside every function, where upstream means outside the module scope. The `strict` option is not supported.

## Known False Negatives

- A promise chain started in a class field initializer is treated as top level.

## When Not To Use It

This rule is off by default. Leave it off in code bases that mix `await` and promise chains on purpose.
