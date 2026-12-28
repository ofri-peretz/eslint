---
title: prefer-block-statement-over-iife
description: 'Prefer a block statement over an immediately invoked function expression that only scopes variables.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-block-statement-over-iife, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer a block statement over an immediately invoked function expression that only scopes variables.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Warning (modern JavaScript)                                                                                                                                  |
| **Auto-Fix** | ✅ Fixable when no comments sit between the statement and its body                                                                                           |
| **Category** | Modernization                                                                                                                                                |
| **Same as**  | [`unicorn/prefer-block-statement-over-iife`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-block-statement-over-iife.md) |

## Rule Details

Prefer `{ … }` over `(() => { … })()` and `(function () { … })()` when the function takes no arguments, is not async or a generator, and its body has no `return`, `var`, direct `eval`, function declaration (scripts only), or (for `function`) `this`/`arguments`/`new.target`. It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```js
(() => {
  const x = compute();
  log(x);
})();
(function () {
  let t = make();
  use(t);
})();
```

### ✅ Correct

```js
{
  const x = compute();
  log(x);
}
(function () {
  var x = 1;
})();
```

## Options

This rule has no options.

## When Not To Use It

Keep the IIFE when you rely on `var`, a `return` value, function-level hoisting, or a strict-mode directive.

## Known False Negatives

- `!function () {}()` and `void (() => {})()` forms.
- IIFEs that take arguments or return values.
- `.call(this)` and `.apply(...)` invocations.
