---
title: prefer-classlist-toggle
description: 'Prefer `classList.toggle(name, force)` over choosing between `classList.add()` and `classList.remove()` with a condition.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-classlist-toggle, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `classList.toggle(name, force)` over choosing between `classList.add()` and `classList.remove()` with a condition.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Warning (modern JavaScript)                                                                                                                |
| **Auto-Fix** | ✅ Fixable when the result is unused and there are no comments inside; a condition not known to be boolean is coerced with `!!`            |
| **Category** | Modernization                                                                                                                              |
| **Same as**  | [`unicorn/prefer-classlist-toggle`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-classlist-toggle.md) |

## Rule Details

Prefer `el.classList.toggle(name, condition)` over an `if`/`else` or a conditional expression that calls `classList.add(name)` in one branch and `classList.remove(name)` in the other on the same element with the same class. It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```js
if (isOpen) {
  el.classList.add('open');
} else {
  el.classList.remove('open');
}
```

### ✅ Correct

```js
el.classList.toggle('open', !!isOpen);
```

## Options

This rule has no options.

## When Not To Use It

Turn it off if you support browsers without the second argument of `classList.toggle` (IE 11).

## Known False Negatives

- Receivers that are calls or computed members: they might not be the same element twice.
- Calls with several class names.
