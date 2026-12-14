---
title: no-duplicate-branch-body
description: Disallow two branches of one if/else chain or switch with the same body.
tags: ['reliability', 'correctness', 'ai-generated-code']
category: quality
autofix: false
---

> **Keywords:** no-duplicate-branch-body, duplicate branches, duplicate if branches, duplicate switch case, copy-paste, ESLint rule, oxlint

<!-- @rule-summary -->

Two branches of one `if`/`else` chain or `switch` with the same body. Either the conditions belong together (`if (a || b)`, stacked `case` labels), or one body was copied and never changed to do what its condition promised.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Medium (one condition runs the wrong code)                                                                                                                                                                                                                   |
| **Auto-Fix** | None: the right rewrite depends on intent                                                                                                                                                                                                                    |
| **Category** | Reliability                                                                                                                                                                                                                                                  |
| **Same as**  | [`sonarjs/no-duplicated-branches`](https://sonarsource.github.io/rspec/#/rspec/?search=no-duplicated-branches), [`unicorn/no-duplicate-if-branches`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-duplicate-if-branches.md) |

## Examples

### ❌ Incorrect

```js
if (status === 401) {
  clearSession();
  redirect('/login');
} else if (status === 403) {
  clearSession();
  redirect('/login'); // meant '/forbidden'
}

switch (event) {
  case 'save':
    validate();
    persist();
    break;
  case 'autosave':
    validate();
    persist();
    break;
}
```

### ✅ Correct

```js
if (status === 401) {
  clearSession();
  redirect('/login');
} else if (status === 403) {
  redirect('/forbidden');
}

switch (event) {
  case 'save':
  case 'autosave':
    validate();
    persist();
    break;
}
```

## What is not reported

- Bodies of a single statement (`return null;`): one line per condition is often clearer than merging conditions.
- An `else if` body equal to a branch that is not directly above it. The conditions in between may guard it (`else if (!d)` before `else if (s.key > d.key)`), so merging would reorder them. A final `else` and `switch` cases are still compared with every earlier branch.
- A chain or switch where every branch is the same; [`no-all-identical-branches`](./no-all-identical-branches.md) reports that once.

## When Not To Use It

Turn it off if `sonarjs/no-duplicated-branches` already runs on the same files.
