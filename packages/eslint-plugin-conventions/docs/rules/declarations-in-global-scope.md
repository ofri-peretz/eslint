---
title: declarations-in-global-scope
description: 'Declare nothing in the global scope of a script.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** declarations-in-global-scope, ESLint rule, oxlint

<!-- @rule-summary -->

Declare nothing in the global scope of a script.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------ |
| **Severity** | Medium                                                                                                 |
| **Auto-Fix** | None                                                                                                   |
| **Category** | Conventions                                                                                            |
| **Same as**  | [`sonarjs/declarations-in-global-scope`](https://sonarsource.github.io/rspec/#/rspec/S3798/javascript) |

## Examples

### ❌ Incorrect

```js
var counter = 0;
function tick() {} // in a script
```

### ✅ Correct

```js
(function () {
  let counter = 0;
  function tick() {}
})();
```

## Options

This rule has no options. It reports a function declaration or a `var` at the top level of a **script**. `let`, `const` and `class` do not create global properties and pass; an ES module has its own scope and is never reported.

## Known False Negatives

- CommonJS files: their top level is a function scope.

## When Not To Use It

Turn it off in ES modules and CommonJS packages, where it can never report.
