---
title: no-global-object-property-assignment
description: 'Disallow assigning a property of the global object'
tags: ['reliability', 'state']
category: quality
autofix: false
---

> **Keywords:** no-global-object-property-assignment, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

A property written on `globalThis`, `global`, `window` or `self` is shared by every module in the process, with no import to show who depends on it.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | MEDIUM                                                                                                                                                               |
| **Auto-Fix** | No                                                                                                                                                                   |
| **Category** | Quality                                                                                                                                                              |
| **Same as**  | [`unicorn/no-global-object-property-assignment`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-global-object-property-assignment.md) |

## Examples

### ❌ Incorrect

```ts
globalThis.config = config;
window.handler ||= handle;
```

### ✅ Correct

```ts
export const config = load();
```

## What is not reported

- Reads, calls and `delete`.
- A local variable named `window` or `self`.
- A computed name that is not known, `globalThis[key] = 1`.
- Test files, where stubbing a global is the point.

## Options

This rule has no options.

## Known False Negatives

- Writes through an alias (`const root = globalThis`).
- `Object.assign`, `Reflect.set`, `Object.defineProperty`.

## When Not To Use It

Turn it off for polyfills and for the entry point that installs browser handlers such as `window.onerror`.
