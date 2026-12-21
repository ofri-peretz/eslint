---
title: no-future-reserved-word
description: Disallow naming a variable, parameter, function or class with a future reserved word.
tags: ['reliability', 'syntax']
category: quality
autofix: false
---

> **Keywords:** no-future-reserved-word, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

Words such as `package`, `interface`, `let`, `static`, `yield` and `await` are reserved by the language. Used as the name of a variable, parameter, function, class or type they are a syntax error in strict mode, in modules and in newer engines, or they change meaning when the code moves. The rule reports each declaration whose binding is one of those words. Property keys, member accesses and method names are not bindings and are not reported.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                          |
| **Auto-Fix** | No                                                                                              |
| **Category** | Reliability                                                                                     |
| **Same as**  | [`sonarjs/future-reserved-words`](https://sonarsource.github.io/rspec/#/rspec/S1527/javascript) |

## Examples

### ❌ Incorrect

```js
var package = require('./package.json');
function render(interface) {}
try {
  run();
} catch (static) {}
```

### ✅ Correct

```js
var pkg = require('./package.json');
function render(iface) {}
try {
  run();
} catch (error) {}
const settings = { package: pkg, static: true }; // property keys are fine
```

## What is not reported

- A property key, a member access or a method name: `{ package: 1 }`, `o.public`, `class A { static() {} }`.
- A name that merely contains a reserved word: `packageName`, `awaiting`, `letter`.
- A name that is not declared in the file (no binding is created).

## Options

This rule has no options.

## When Not To Use It

Turn it off for a file that must run in an old sloppy-mode engine where these names are allowed and renaming is not possible, such as a vendored legacy script. Modern TypeScript and module code rejects these names already, so the rule is on in the recommended preset.

## Known False Negatives

- A declaration the parser already rejects (a hard keyword such as `class` as a name) is a parse error, not a finding of this rule.
- A word the language reserves in a future edition but is not in the list above is not reported.
