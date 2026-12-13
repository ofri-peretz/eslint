---
title: no-misleading-unbraced-body
description: Disallow an unbraced if or loop body followed by a statement indented as if it belonged to the body.
tags: ['maintainability', 'readability']
category: quality
autofix: false
---

> **Keywords:** no-misleading-unbraced-body, ESLint rule, oxlint

<!-- @rule-summary -->

Without braces only the first statement belongs to the `if` or loop. When the next statement is indented like the body, the code reads as if both are guarded and only one is.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                               |
| **Auto-Fix** | None                                                                                                 |
| **Category** | Maintainability                                                                                      |
| **Same as**  | [`sonarjs/no-unenclosed-multiline-block`](https://sonarsource.github.io/rspec/#/rspec/?search=S2681) |

## Examples

### ❌ Incorrect

```js
if (ready) load();
render();

for (const x of xs) visit(x);
count++;
```

### ✅ Correct

```js
if (ready) {
  load();
  render();
}

if (ready) load();
render();
```

## What is not reported

- A braced body.
- An `if` with an `else`.
- A following statement that lines up with the `if` or is dedented below the body.

## When Not To Use It

Turn it off if `sonarjs/no-unenclosed-multiline-block` already runs, or if a formatter enforces braces (`curly`).
