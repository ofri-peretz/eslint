---
title: no-outer-scope-in-isolated-function
description: Disallow functions that are serialised and run elsewhere from using variables of their enclosing scope.
tags: ['maintainability', 'correctness']
category: quality
autofix: false
---

> **Keywords:** no-outer-scope-in-isolated-function, isolated function, makeSynchronous, workerize, closure, serialised function, ESLint rule, oxlint

<!-- @rule-summary -->

Some functions are turned into text and run in another context: a worker, a browser page, a synchronous child process. A variable they capture from the surrounding scope does not exist there. A function is isolated when an `@isolated` comment precedes it (or its declaration, `export` or property) or when it is passed to `makeSynchronous` or `workerize`. Globals and the function's own variables are fine.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | High                                                                                                                             |
| **Auto-Fix** | None                                                                                                                             |
| **Category** | Maintainability                                                                                                                  |
| **Same as**  | [`unicorn/isolated-functions`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/isolated-functions.md) |

## Examples

### ❌ Incorrect

```js
const base = 'https://example.com';

const fetchPage = makeSynchronous(async (path) => {
  return fetch(base + path);
});
```

### ✅ Correct

```js
const fetchPage = makeSynchronous(async (path) => {
  const base = 'https://example.com';
  return fetch(base + path);
});
```

## Options

| Option      | Type     | Default                            | Meaning                                                     |
| ----------- | -------- | ---------------------------------- | ----------------------------------------------------------- |
| `functions` | string[] | `['makeSynchronous', 'workerize']` | Names of functions whose callback argument is isolated.     |
| `comments`  | string[] | `['@isolated']`                    | Text in a preceding comment that marks a function isolated. |

## What is not reported

- Global names (`fetch`, `Math`, `document`): they exist wherever the function runs.
- A variable declared inside the isolated function, including inside nested functions.
- Type-only references, which are erased.

## Known False Negatives

- `this` and `super` inside an isolated function are not reported.
- Undeclared names that are not defined in any scope are not reported, even if they are not real globals where the code runs.
- Functions isolated by other means (`page.evaluate`, `browser.execute`, `chrome.scripting.executeScript`) are only checked when marked with a comment or listed in `functions`.

## When Not To Use It

Turn it off if `unicorn/isolated-functions` already runs on the same files, or if the project never serialises functions.
