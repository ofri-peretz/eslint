---
title: no-then-property
description: Disallow defining a then property, which makes a value look like a promise to await.
tags: ['reliability', 'correctness', 'ai-generated-code']
category: quality
autofix: false
---

> **Keywords:** no-then-property, thenable, then property, await, promise resolution, ESLint rule, oxlint

<!-- @rule-summary -->

Any value with a `then` method is a promise as far as `await`, `Promise.resolve` and `return` from an async function are concerned. `await config` calls `config.then` and waits for a callback that may never come, or resolves to something other than `config`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------ |
| **Severity** | High (an await that hangs or returns the wrong value)                                                              |
| **Auto-Fix** | None: the right rewrite depends on intent                                                                          |
| **Category** | Reliability                                                                                                        |
| **Same as**  | [`unicorn/no-thenable`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-thenable.md) |

## Examples

### ❌ Incorrect

```js
const query = {
  then(onDone) {
    run(this).then(onDone);
  },
};

class Builder {
  then(next) {
    return next(this);
  }
}

export function then() {}
export * as then from './handlers';
Object.defineProperty(result, 'then', { value: next });
```

### ✅ Correct

```js
const query = {
  execute() {
    return run(this);
  },
};

class Builder {
  andThen(next) {
    return next(this);
  }
}
```

## What is not reported

- Calling or reading `then` (`p.then(f)`, `const { then } = p`).
- A local `then` variable that is not exported.
- An object that also has an `is`, `not`, `otherwise`, `if` or `else` key: a Joi or yup `when({ is, then, otherwise })` or `when({ not, then })` condition or a JSON Schema `{ if, then, else }` is a schema node, and nothing awaits it.

## When Not To Use It

Turn it off for a library that implements a promise-like API on purpose, or if `unicorn/no-thenable` already runs on the same files.
