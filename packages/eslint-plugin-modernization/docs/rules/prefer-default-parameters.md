---
title: prefer-default-parameters
description: 'Prefer default parameters and destructuring defaults over fallbacks in the function body.'
tags: ['modernization']
category: modernization
autofix: false
---

> **Keywords:** prefer-default-parameters, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer default parameters and destructuring defaults over fallbacks in the function body.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                                                    |
| **Auto-Fix** | Report only                                                                                                                                    |
| **Category** | Modernization                                                                                                                                  |
| **Same as**  | [`unicorn/prefer-default-parameters`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-default-parameters.md) |

## Rule Details

Report a parameter or destructured binding that is reassigned with its own fallback (`p = p ?? d`, `p ||= d`, `if (p === undefined) p = d`), or that is only ever read through the same fallback (`p ?? d`). The default must be a literal, an earlier binding or a module constant. `??` also covers `null`, which a default does not; report only. It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```js
function connect(options) {
  options = options ?? {};
  return open(options);
}
```

### ✅ Correct

```js
function connect(options = {}) {
  return open(options);
}
```

## Options

### `checkFallbackExpressions`

Also report bindings that are only read through a fallback. Default: `true`.

## When Not To Use It

Keep the assignment when `null` must also fall back: a default parameter replaces only `undefined`.

## Known False Negatives

- Defaults computed by calls or other dynamic expressions.
- With types, fallbacks a default would not reproduce (nullable for `??`, a falsy primitive for `||`, `any`).
- Member or call fallbacks such as `p ?? options.size`.
- A reassignment after a statement that calls something.
- An imported default that is not the first thing the function evaluates (an import is a live binding).
- In TypeScript, a parameter that is reassigned with its fallback and written again later.
