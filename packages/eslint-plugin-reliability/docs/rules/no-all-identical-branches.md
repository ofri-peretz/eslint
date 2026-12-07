---
title: no-all-identical-branches
description: Disallow conditionals whose branches all do the same thing.
tags: ['reliability', 'correctness', 'ai-generated-code']
category: quality
autofix: false
---

> **Keywords:** no-all-identical-branches, duplicate branches, identical if else, dead condition, copy-paste, ESLint rule, oxlint

<!-- @rule-summary -->

When every branch of an `if`/`else` chain, every case of a `switch` with `default`, or both arms of a ternary run the same code, the condition decides nothing. Either the check is dead, or one branch was meant to differ and a copy-paste left it unchanged.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| **Severity** | High (a condition that does nothing)                                                                                   |
| **Auto-Fix** | None: the right rewrite depends on intent                                                                              |
| **Category** | Reliability                                                                                                            |
| **Same as**  | [`sonarjs/no-all-duplicated-branches`](https://sonarsource.github.io/rspec/#/rspec/?search=no-all-duplicated-branches) |

## Examples

### ❌ Incorrect

```js
if (user.isAdmin) {
  render(fullView);
} else {
  render(fullView); // meant limitedView
}

const label = done ? 'Saved' : 'Saved';

switch (level) {
  case 'warn':
    notify();
    break;
  default:
    notify();
}
```

### ✅ Correct

```js
if (user.isAdmin) {
  render(fullView);
} else {
  render(limitedView);
}

const label = done ? 'Saved' : 'Saving';
```

## What is not reported

- An `if`/`else if` chain with no final `else`, or a `switch` with no `default`: some values do nothing, so the condition still matters.
- Branches that are all empty.

## When Not To Use It

Turn it off if `sonarjs/no-all-duplicated-branches` already runs on the same files.
