---
title: no-unused-builtin-method-return
description: Disallow discarding the result of a non-mutating builtin array method.
tags: ['maintainability', 'correctness']
category: quality
autofix: false
---

> **Keywords:** no-unused-builtin-method-return, map, filter, slice, concat, unused result, ESLint rule, oxlint

<!-- @rule-summary -->

`items.map(f);` as a statement does nothing observable: `map`, `filter`, `slice`, `concat`, `join` and the other non-mutating array methods only compute a value. The rule reports such a statement when the receiver is provably a builtin array.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                                                                                      |
| **Auto-Fix** | None                                                                                                                                                                     |
| **Category** | Maintainability                                                                                                                                                          |
| **Same as**  | [`unicorn/no-unused-builtin-method-return`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unused-builtin-method-return.md) (arrays only) |

## Examples

### ❌ Incorrect

```js
const items = [1, 2, 3];
items.map(log);
items.filter(isOdd);
items.slice(1);
```

### ✅ Correct

```js
const items = [1, 2, 3];
items.forEach(log);
const odd = items.filter(isOdd);
void items.map(log); // an explicit discard
```

## Options

This rule has no options.

## What is not reported

- A receiver that is not proven to be a builtin array: a parameter without an annotation, `this.items`, a class with its own `map`.
- Mutating methods (`push`, `sort`, `reverse`, `splice`, `fill`, ...) and `forEach`/`reduce`, which may be called for effect.
- A call whose result is used in any way, including `void`.
- `a?.map(f)`, `a.map?.(f)`, `a[method](f)`.

## Known False Negatives

- Methods of `Set`, `Map`, strings and `Temporal` objects are not covered, only arrays.
- A discarded result inside a sequence expression, a conditional or `&&` is not reported (`ok && items.map(f);`).
- `find`, `some`, `every` and `includes` are reported even though a callback could have side effects, because calling them for those effects is what `forEach` is for.

## When Not To Use It

Turn it off if you rely on `map` callbacks for effects and accept that style.
