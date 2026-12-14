---
title: no-global-this
description: 'Disallow `this` at the top level of a module or script.'
tags: ['modernization']
category: modernization
autofix: false
---

> **Keywords:** no-global-this, ESLint rule, oxlint

<!-- @rule-summary -->

Disallow `this` at the top level of a module or script.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                              |
| **Auto-Fix** | None                                                                                     |
| **Category** | Modernization                                                                            |
| **Same as**  | [`sonarjs/no-global-this`](https://sonarsource.github.io/rspec/#/rspec/S2990/javascript) |

## Examples

### ❌ Incorrect

```js
this.config = load();
```

### ✅ Correct

```js
globalThis.config = load();
```

## Options

This rule has no options.

## Known False Negatives

- `this` inside functions, class members, static blocks and class field initialisers.
- Arrow functions inside those.

Unlike `sonarjs/no-global-this`, which targets `this.x` property access, this rule reports any top-level `this`.

## When Not To Use It

Turn it off if `sonarjs/no-global-this` already runs on the same files.
