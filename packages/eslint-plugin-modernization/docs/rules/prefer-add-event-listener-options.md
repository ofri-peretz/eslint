---
title: prefer-add-event-listener-options
description: 'Prefer an options object over a boolean in `.addEventListener()`.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-add-event-listener-options, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer an options object over a boolean in `.addEventListener()`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                                                                    |
| **Auto-Fix** | ✅ Fixable                                                                                                                                                     |
| **Category** | Modernization                                                                                                                                                  |
| **Same as**  | [`unicorn/prefer-add-event-listener-options`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-add-event-listener-options.md) |

## Rule Details

Prefer an options object over a boolean in `.addEventListener()`. It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```js
el.addEventListener('click', handler, true);
```

### ✅ Correct

```js
el.addEventListener('click', handler, { capture: true });
```

## Options

This rule has no options.

## When Not To Use It

Turn it off if `unicorn/prefer-add-event-listener-options` already runs on the same files.

## Known False Negatives

- A `useCapture` held in a variable or expression, since it is not provably a boolean.
- A fourth argument (`wantsUntrusted`), which is left alone.
- `removeEventListener`, which upstream does not check.
