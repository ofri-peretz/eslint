---
title: prefer-add-event-listener
description: 'Prefer `addEventListener` over assigning a function to an `on<event>` property.'
tags: ['modernization']
category: modernization
autofix: false
---

> **Keywords:** prefer-add-event-listener, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `addEventListener` over assigning a function to an `on<event>` property.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                                                    |
| **Auto-Fix** | ❌ Report only                                                                                                                                 |
| **Category** | Modernization                                                                                                                                  |
| **Same as**  | [`unicorn/prefer-add-event-listener`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-add-event-listener.md) |

## Rule Details

Prefer `addEventListener` over assigning a function to an `on<event>` property. The rule reports only; `el.onclick = fn` replaces any earlier handler while `addEventListener` adds one, so the rewrite is not behavior-preserving. `el.onclick = null` is never reported.

## Examples

### ❌ Incorrect

```js
button.onclick = () => go();
```

### ✅ Correct

```js
button.addEventListener('click', () => go());
```

## Options

This rule has no options.

## When Not To Use It

Turn it off for code that relies on the single-handler replace semantics, or `unicorn/prefer-add-event-listener` already runs on the same files.

## Known False Negatives

- `on<event>` names outside the built-in DOM event list.
- `onerror`, whose `window.onerror` signature differs from an `error` listener (skipped on purpose).
- Assignments that are not a standalone statement, or computed keys that are not a static string (`el[name] = fn`; `el['onclick'] = fn` is flagged).
- Handlers installed through `Object.assign` or `setAttribute`.
