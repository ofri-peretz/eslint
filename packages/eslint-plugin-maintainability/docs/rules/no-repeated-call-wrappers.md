---
title: no-repeated-call-wrappers
description: Disallow wrapping every call of a function in the same conversion.
tags: ['maintainability', 'redundancy']
category: quality
autofix: false
---

> **Keywords:** no-repeated-call-wrappers, repeated wrapper, String, Number, Boolean, BigInt, ESLint rule, oxlint

<!-- @rule-summary -->

When every call of a local function is wrapped in the same `String(…)`, `Number(…)`, `Boolean(…)`, `BigInt(…)` or `new X(…)`, the wrapper belongs in the function's body, once. The rule reports the function's name when all of its calls in the file use the same wrapper.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                            |
| **Auto-Fix** | None                                                                                                                                           |
| **Category** | Maintainability                                                                                                                                |
| **Same as**  | [`unicorn/no-repeated-call-wrappers`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-repeated-call-wrappers.md) |

## Examples

### ❌ Incorrect

```js
function getId() {
  return 1;
}
String(getId());
String(getId());
```

### ✅ Correct

```js
function getId() {
  return String(1);
}
getId();
getId();
```

## Options

This rule has no options.

## What is not reported

- A function with a single call, or with any call that is not wrapped in the same conversion.
- Recursive functions, where a call sits inside the function itself.
- Async functions and generators.
- Wrappers whose name is shadowed by a local declaration at a call site.
- Arrow functions and function expressions: only `function` declarations are checked.

## Known False Negatives

- Wrappers with a second argument, such as `String(f(), x)`, are not checked.
- Calls made through a reference other than a direct call (for example `const g = f`) are not counted.

## When Not To Use It

Turn it off if `unicorn/no-repeated-call-wrappers` already runs on the same files.
