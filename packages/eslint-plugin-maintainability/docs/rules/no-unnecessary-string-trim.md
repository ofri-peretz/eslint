---
title: no-unnecessary-string-trim
description: Disallow trim() before startsWith() or endsWith() on a builtin string when trimStart() or trimEnd() is enough.
tags: ['maintainability', 'redundancy']
category: quality
autofix: false
---

> **Keywords:** no-unnecessary-string-trim, trim, trimStart, trimEnd, startsWith, endsWith, ESLint rule, oxlint

<!-- @rule-summary -->

`s.trim().startsWith(x)` also trims the end, which `startsWith` never reads, so `s.trimStart().startsWith(x)` does the same. The same holds for `endsWith` and `trimEnd`. The rule reports these only when the receiver is provably a builtin string and the search string is a static string whose edge cannot reach into the trimmed whitespace.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                         |
| **Auto-Fix** | None                                                                                                                                                        |
| **Category** | Maintainability                                                                                                                                             |
| **Same as**  | [`unicorn/no-unnecessary-string-trim`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-string-trim.md) (narrower) |

## Examples

### ❌ Incorrect

```js
const name = String(input);
name.trim().startsWith('Dr.');
name.trim().endsWith('.js');
```

### ✅ Correct

```js
const name = String(input);
name.trimStart().startsWith('Dr.');
name.trimEnd().endsWith('.js');
```

## Options

This rule has no options.

## What is not reported

- A receiver that is not proven to be a builtin string (a parameter without an annotation, `this.name`, a class with its own `trim()`).
- `startsWith('x ')`: a trailing space in the search could match the trailing whitespace that `trim()` removes, so `trimStart()` changes the result. Likewise `endsWith(' x')`.
- A search that is not a static string, a second `position` argument, no argument.
- `a?.trim()`, `a.trim?.()`, `a[method]()`.

## Known False Negatives

- `name.trim().startsWith(prefix)` with a variable `prefix` is not reported: it may start with whitespace-sensitive text only at the end, but the rule cannot know.
- A receiver typed through anything but `string`, a string literal, a template, `String(…)`, or a chain of those is not proven (for example `this.name`, a parameter typed `Name`).
- A `trim()` that is stored in a variable before `startsWith` is called is not followed.

## When Not To Use It

Turn it off if the code base trims on both sides on purpose for symmetry.
