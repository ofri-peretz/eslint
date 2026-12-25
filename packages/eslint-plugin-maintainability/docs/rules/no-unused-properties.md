---
title: no-unused-properties
description: Disallow properties of a local object literal that the file never reads.
tags: ['maintainability', 'dead-code']
category: quality
autofix: false
---

> **Keywords:** no-unused-properties, dead code, unused object property, ESLint rule, oxlint

<!-- @rule-summary -->

`const config = { a: 1, b: 2 }` where the file only ever reads `config.a` leaves `b` as dead data. The rule reports a property of a local `const` object literal that no `config.x` or `config['x']` in the file names, and stays silent as soon as the object could be read some other way.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                             |
| **Auto-Fix** | None                                                                                                                                            |
| **Category** | Maintainability                                                                                                                                 |
| **Same as**  | [`unicorn/no-unused-properties`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unused-properties.md) (narrower) |

## Examples

### ❌ Incorrect

```js
const limits = { min: 1, max: 10, step: 2 };
console.log(limits.min, limits.max);
```

### ✅ Correct

```js
const limits = { min: 1, max: 10 };
console.log(limits.min, limits.max);
```

## Options

This rule has no options.

## What is not reported

The rule judges a `const` bound to an object literal (also through `as const` and `satisfies`) and reports nothing when the object may be read in a way it cannot see:

- Any use of the variable that is not `variable.name` or `variable['name']`: passed on, returned, exported (`export const`, `export { x }`, `export default x`), spread, destructured, iterated (`Object.keys`), tested with `in`, used as a key.
- A read through a key that is not a static string: `config[key]`, `config[0]`.
- An object with a spread entry, a method, a getter, a setter or a `function` value: `this` can read any property.
- A property with a dynamic computed key (`[key]: v`) and `__proto__`.
- A top-level `const` of a script (global scope), `let` and `var`.
- A file that calls `eval`.
- An object that is never read at all: that is `no-unused-vars`' finding.

A write (`config.b = 3`) counts as a use of `b`.

## Known False Negatives

- A property that is read only through a destructuring (`const { a } = config`) is a use of the whole object, so nothing in that object is reported.
- Nested objects (`config.inner.x`) are judged one level at a time; unused properties of `inner` are not found.
- Objects bound with `let` or `var`, object properties of class fields, and objects returned from functions are not examined.

## When Not To Use It

Turn it off in files that are mostly data tables where unread entries are deliberate documentation.
