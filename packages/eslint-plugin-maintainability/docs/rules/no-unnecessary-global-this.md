---
title: no-unnecessary-global-this
description: Disallow reading built-in globals through `globalThis`.
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-unnecessary-global-this, ESLint rule, oxlint

<!-- @rule-summary -->

`globalThis.setTimeout(f)` reads the same global as `setTimeout(f)`. Existence checks (`if (globalThis.x)`, `globalThis.x ?? y`) are kept, because they rely on the read not throwing. Report-only.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                                                              |
| **Auto-Fix** | None                                                                                                                                             |
| **Category** | Maintainability                                                                                                                                  |
| **Same as**  | [`unicorn/no-unnecessary-global-this`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-global-this.md) |

## Examples

### ❌ Incorrect

```js
globalThis.setTimeout(run, 0);
const url = globalThis.fetch;
```

### ✅ Correct

```js
setTimeout(run, 0);
if (globalThis.fetch) {
}
```

## Options

This rule has no options.

## What is not reported

- Existence checks: a logical operand, `!x`, a comparison with `null` or `undefined`, or an `if`, `while`, `for` or conditional test.
- Writes: assignment, update, `delete`, and destructuring targets.
- Optional chains (`globalThis.x?.y`, `globalThis.x?.()`).
- `globalThis.eval(...)`, which is an indirect eval.
- Names that are not identifiers or are reserved words.
- Globals declared in the source, or shadowed by a binding.

## Known False Negatives

- A global that is not configured in ESLint's globals (`languageOptions.globals`) is not reported, because the rule cannot tell it exists.

## When Not To Use It

Turn it off in code that feature-detects globals through a plain `globalThis` read on purpose. Unicorn's `no-unnecessary-global-this` also offers a fix; this rule does not.
