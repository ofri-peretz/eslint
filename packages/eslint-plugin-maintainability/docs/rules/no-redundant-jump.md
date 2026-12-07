---
title: no-redundant-jump
description: Disallow a bare return or continue that is the last thing its function or loop does.
tags: ['maintainability', 'readability']
category: quality
autofix: false
---

> **Keywords:** no-redundant-jump, useless return, useless continue, redundant jump, ESLint rule, oxlint

<!-- @rule-summary -->

A bare `return;` at the end of a function, or a bare `continue;` at the end of a loop body, jumps to where control was going anyway. The tail is followed through blocks and through both arms of a trailing `if`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                                                                                                      |
| **Auto-Fix** | None                                                                                                                                                                                                                                     |
| **Category** | Maintainability                                                                                                                                                                                                                          |
| **Same as**  | [`sonarjs/no-redundant-jump`](https://sonarsource.github.io/rspec/#/rspec/?search=no-redundant-jump), [`unicorn/no-useless-continue`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-continue.md) |

## Examples

### ❌ Incorrect

```js
function save(item) {
  if (!item) {
    warn();
    return;
  }
  store(item);
  return;
}

for (const x of xs) {
  if (x.skip) continue;
}
```

### ✅ Correct

```js
function save(item) {
  if (!item) {
    warn();
    return;
  }
  store(item);
}
```

## What is not reported

- A `return` with a value, or a labelled `continue`.
- A jump inside `try`, `switch` or a labelled statement, where leaving early can skip code.
- A `return` inside a loop, which exits the loop early.

## When Not To Use It

Turn it off if `sonarjs/no-redundant-jump` or `unicorn/no-useless-continue` already runs on the same files.
