---
title: consistent-new-call
description: Disallow calling the same function both with and without `new`.
tags: ['reliability', 'functions']
category: quality
autofix: false
---

> **Keywords:** consistent-new-call, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

A function called as `f()` in one place and `new f()` in another is wrong in one of them: a constructor called without `new` loses `this` (or throws for a class), and a plain function called with `new` returns a fresh object instead of its result. The rule resolves the callee to a binding declared or imported in the file and reports the first call that disagrees with an earlier one, once per binding. Globals the language allows either way (`Date`, `Error`, `Array`) have no declaration and are never reported.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------- |
| **Severity** | High                                                                                                 |
| **Auto-Fix** | No                                                                                                   |
| **Category** | Reliability                                                                                          |
| **Same as**  | [`sonarjs/inconsistent-function-call`](https://sonarsource.github.io/rspec/#/rspec/S3686/javascript) |

## Examples

### ❌ Incorrect

```js
function Person(name) {
  this.name = name;
}
const a = new Person('a');
const b = Person('b'); // reported: called without new on line 3, with new on line 2
```

### ✅ Correct

```js
function Person(name) {
  this.name = name;
}
const a = new Person('a');
const b = new Person('b');

const made = Error('x'); // a global: either form is allowed
```

## What is not reported

- A global such as `Date`, `Error`, `Array` or `Object`: there is no declaration in the file.
- A member callee (`ns.f()` and `new ns.f()`) or a name with no declaration.
- Two calls that resolve to different bindings, for example a parameter that shadows the function.

## Options

This rule has no options.

## When Not To Use It

Turn it off for a wrapper that is meant to work with and without `new` and that you call both ways on purpose. Such a function normally checks `new.target`; keep the rule on and call it one way instead. The rule is on in the recommended preset.

## Known False Negatives

- Calls through a member (`ns.F()` / `new ns.F()`), an alias (`const G = F; G(); new F()`) or a computed callee are not tracked.
- A function that is imported from an untyped module is tracked by name only; the rule cannot know it is a constructor.
- Only the first disagreement per binding is reported.
