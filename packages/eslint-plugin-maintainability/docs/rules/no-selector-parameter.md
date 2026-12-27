---
title: no-selector-parameter
description: Disallow a boolean parameter that selects between two behaviours
tags: ['maintainability', 'readability']
category: quality
autofix: false
---

> **Keywords:** no-selector-parameter, ESLint rule, oxlint

<!-- @rule-summary -->

A boolean parameter the whole body branches on is two functions wearing one name.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                           |
| **Auto-Fix** | None                                                                                                          |
| **Category** | Maintainability                                                                                               |
| **Same as**  | [`sonarjs/no-selector-parameter`](https://github.com/SonarSource/SonarJS/tree/master/packages/jsts/src/rules) |

## Examples

### ❌ Incorrect

```ts
function save(draft: boolean) {
  if (draft) a();
  else b();
}
```

### ✅ Correct

```ts
function saveDraft() {
  a();
}
function publish() {
  b();
}
```

## Options

This rule has no options.

## What is not reported

- Callbacks and destructured options.

## Known False Negatives

- A flag that selects only part of the body.
- An untyped parameter with no default, without type information.

## When Not To Use It

Turn it off where the team accepts this pattern on purpose.
