---
title: max-nested-calls
description: Limit how deep calls are nested inside call arguments.
tags: ['maintainability', 'complexity']
category: quality
autofix: false
---

> **Keywords:** max-nested-calls, nested calls, call depth, inside-out, ESLint rule, oxlint

<!-- @rule-summary -->

`a(b(c(d())))` reads inside-out. A call (or `new`) is nested one level for each call it is an argument of. A function, class, static block or JSX boundary starts the count again. The default maximum is 3.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                          |
| **Auto-Fix** | None                                                                                                                         |
| **Category** | Maintainability                                                                                                              |
| **Same as**  | [`unicorn/max-nested-calls`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/max-nested-calls.md) |

## Examples

### ❌ Incorrect

```js
render(format(parse(read(path))));
```

### ✅ Correct

```js
const raw = read(path);
render(format(parse(raw)));
```

## Options

| Option | Type        | Default | Meaning                       |
| ------ | ----------- | ------- | ----------------------------- |
| `max`  | integer ≥ 1 | `3`     | Deepest allowed call nesting. |

## What is not reported

- Method chains (`a().b().c()`): a call on the result is not an argument.
- Calls inside a callback, class or JSX child: the count restarts there.

## Known False Negatives

- Nesting through a non-call wrapper, such as `a(b ? c(d(e())) : 0)`, is still counted only through arguments of calls on the path; array and object wrappers between calls do not add depth.

## When Not To Use It

Turn it off if `unicorn/max-nested-calls` already runs on the same files.
