---
title: no-duplicate-string
description: Disallow the same long string literal repeated across a file.
tags: ['maintainability', 'readability']
category: quality
autofix: false
---

> **Keywords:** no-duplicate-string, ESLint rule, oxlint

<!-- @rule-summary -->

Repeated literals drift apart when one is edited. A constant has one place to change.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                        |
| **Auto-Fix** | None                                                                                       |
| **Category** | Maintainability                                                                            |
| **Same as**  | [`sonarjs/no-duplicate-string`](https://sonarsource.github.io/rspec/#/rspec/?search=S1192) |

## Examples

### ❌ Incorrect

```js
f('some long text');
g('some long text');
h('some long text');
```

### ✅ Correct

```js
const TEXT = 'some long text';
f(TEXT);
g(TEXT);
h(TEXT);
```

## Options

`threshold` (integer ≥ 2, default `3`): how many times a string may repeat before it is reported.

`ignoreStrings` (string, default `application/json`): comma-separated strings to skip.

`ignoreTestFiles` (boolean, default `true`): skip test and example files. Titles, fixtures and assertion messages repeat on purpose there, and SonarQube runs the same rule (S1192) on main sources only. Skipped paths are `*.test.*`, `*.spec.*`, `*.mock.*`, `*.fixture.*` and `*.stories.*`, a bare `test.*` or `tests.*` file (any JS or TS extension), and anything under a test, fixtures, mocks, `examples/` or `samples/` directory. Set it to `false` to report there too.

## Known False Negatives

Options `threshold` (default 3) and `ignoreStrings` (comma-separated). Strings under 10 characters, without a separator, MIME types, module specifiers, keys, JSX attributes, directives and type literals are skipped.

## When Not To Use It

Turn it off if `sonarjs/no-duplicate-string` already runs on the same files.
