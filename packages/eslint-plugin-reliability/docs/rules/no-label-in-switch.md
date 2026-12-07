---
title: no-label-in-switch
description: Disallow labels directly inside a switch case, usually a missing case keyword.
tags: ['reliability', 'correctness', 'ai-generated-code']
category: quality
autofix: false
---

> **Keywords:** no-label-in-switch, label in switch, missing case keyword, switch case typo, ESLint rule, oxlint

<!-- @rule-summary -->

`case 1: a(); two: b();` parses: `two:` is a statement label, not a case. The value it was meant to match falls to `default` or matches nothing, and the code under the label runs as part of the case above it.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------- |
| **Severity** | High (a case that never matches)                                                                                 |
| **Auto-Fix** | None: the right rewrite depends on intent                                                                        |
| **Category** | Reliability                                                                                                      |
| **Same as**  | [`sonarjs/no-case-label-in-switch`](https://sonarsource.github.io/rspec/#/rspec/?search=no-case-label-in-switch) |

## Examples

### ❌ Incorrect

```js
switch (step) {
  case 'start':
    begin();
    break;
    // meant `case 'finish':`
    finish: end();
    break;
}
```

### ✅ Correct

```js
switch (step) {
  case 'start':
    begin();
    break;
  case 'finish':
    end();
    break;
}
```

## What is not reported

- A label inside a block within a case (`case 1: { loop: for (;;) {} }`), which is deliberate.

## When Not To Use It

Turn it off if `sonarjs/no-case-label-in-switch` already runs on the same files.
