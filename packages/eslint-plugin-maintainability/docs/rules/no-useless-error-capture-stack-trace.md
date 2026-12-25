---
title: no-useless-error-capture-stack-trace
description: Disallow Error.captureStackTrace(this, new.target) in the constructor of a built-in error subclass.
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-useless-error-capture-stack-trace, ESLint rule, oxlint

<!-- @rule-summary -->

The built-in error constructor already captures the stack trace with `new.target` as the top frame, so `Error.captureStackTrace(this, new.target)` and `Error.captureStackTrace(this, this.constructor)` in the constructor of a class that extends `Error` repeat it.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                                  |
| **Auto-Fix** | None                                                                                                                                                                 |
| **Category** | Maintainability                                                                                                                                                      |
| **Same as**  | [`unicorn/no-useless-error-capture-stack-trace`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-error-capture-stack-trace.md) |

## Examples

### ❌ Incorrect

```js
class MyError extends Error {
  constructor(message) {
    super(message);
    Error.captureStackTrace(this, new.target);
  }
}
```

### ✅ Correct

```js
class MyError extends Error {
  constructor(message) {
    super(message);
  }
}
```

## Options

This rule has no options.

## What is not reported

- Classes that do not extend a global built-in error (`Error`, `TypeError`, `RangeError`, ...).
- Calls outside the class constructor, including inside nested functions and arrow functions.
- `Error.captureStackTrace(obj, fn)` with other arguments, and a shadowed `Error`.
- `Error.captureStackTrace(this, MyError)`: with a subclass it hides different frames from the default.

## Known False Negatives

- `Error.captureStackTrace(this, MyError)` (the class name) is deliberately not reported.
- Classes extending a user error base class are not reported, even when the base ends up at `Error`.

## When Not To Use It

Turn it off if you target an engine where the built-in constructor does not capture the stack.
