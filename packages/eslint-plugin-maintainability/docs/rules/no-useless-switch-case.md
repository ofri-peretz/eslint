---
title: no-useless-switch-case
description: Disallow empty cases that only fall through to `default`
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-useless-switch-case, ESLint rule, oxlint

<!-- @rule-summary -->

An empty `case` that falls straight into `default` changes nothing: the value would reach `default` anyway.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                      |
| **Auto-Fix** | Suggestion                                                                                                                               |
| **Category** | Maintainability                                                                                                                          |
| **Same as**  | [`unicorn/no-useless-switch-case`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-switch-case.md) |

## Examples

### ❌ Incorrect

```js
switch (x) {
  case a:
  default:
    run();
}
```

### ✅ Correct

```js
switch (x) {
  default:
    run();
}
```

## Options

This rule has no options.

## What is not reported

- `case null:`, `case undefined:` and `case void 0:` in TypeScript, which document a union member.

A test that may have a side effect (`case probe():`) is reported without a removal suggestion.

## Known False Negatives

- Empty cases separated from `default` by a case with statements.

## When Not To Use It

Turn it off where the team accepts this pattern on purpose.
