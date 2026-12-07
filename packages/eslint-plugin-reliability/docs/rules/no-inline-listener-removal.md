---
title: no-inline-listener-removal
description: Disallow passing a freshly created function to removeEventListener.
tags: ['reliability', 'dom', 'memory-leak', 'ai-generated-code']
category: quality
autofix: false
---

> **Keywords:** no-inline-listener-removal, removeEventListener arrow function, bind listener leak, ESLint rule, oxlint

<!-- @rule-summary -->

`removeEventListener` removes a listener only when it gets the same function reference that was added. An arrow, a function expression or a `.bind()` call written in the call is a new function, so nothing is removed and the original listener keeps firing and keeps its closure alive.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | High (a listener that is never removed)                                                                                                                      |
| **Auto-Fix** | None                                                                                                                                                         |
| **Category** | Reliability                                                                                                                                                  |
| **Same as**  | [`unicorn/no-invalid-remove-event-listener`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-remove-event-listener.md) |

## Examples

### ❌ Incorrect

```js
window.addEventListener('resize', this.onResize.bind(this));
// later
window.removeEventListener('resize', this.onResize.bind(this));
```

### ✅ Correct

```js
this.handleResize = this.onResize.bind(this);
window.addEventListener('resize', this.handleResize);
// later
window.removeEventListener('resize', this.handleResize);
```

## What is not reported

- A listener passed by name or as a member (`this.onClick`); whether it is the same reference that was added is not checked.
- A call that returns a listener (`handlerFor('x')`), which may return a cached function.

## When Not To Use It

Turn it off if `unicorn/no-invalid-remove-event-listener` already runs on the same files.
